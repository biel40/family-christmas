import { shortDate } from '../lib/dates';
import { isVote, type Vote } from '../lib/votes';

type Selection = { dateIds: string[]; unavailable: boolean };
type Step = 1 | 2 | 3;

async function requestVote(url: string, errorMessage: string, options?: RequestInit): Promise<Vote | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const result = await response.json();
    if (!response.ok || (result.vote !== null && !isVote(result.vote))) {
      throw new Error();
    }
    return result.vote;
  } catch {
    throw new Error(errorMessage);
  } finally {
    clearTimeout(timeout);
  }
}

export function initVoting(root: HTMLElement) {
  const personForm = root.querySelector<HTMLFormElement>('[data-person-form]')!;
  const datesForm = root.querySelector<HTMLFormElement>('[data-dates-form]')!;
  const personFields = personForm.querySelector<HTMLFieldSetElement>('[data-person-fields]')!;
  const personInputs = [...personFields.querySelectorAll<HTMLInputElement>('input[name="persona"]')];
  const dateFields = datesForm.querySelector<HTMLFieldSetElement>('[data-date-fields]')!;
  const dateInputs = [...dateFields.querySelectorAll<HTMLInputElement>('[name="fechas"]')];
  const none = dateFields.querySelector<HTMLInputElement>('[name="ninguna"]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-continue]')!;
  const save = root.querySelector<HTMLButtonElement>('[data-save]')!;
  const back = root.querySelector<HTMLButtonElement>('[data-back]')!;
  const edit = root.querySelector<HTMLButtonElement>('[data-edit]')!;
  const personError = root.querySelector<HTMLElement>('[data-person-error]')!;
  const votedNotice = root.querySelector<HTMLElement>('[data-voted-notice]')!;
  const votedName = root.querySelector<HTMLElement>('[data-voted-name]')!;
  const datesError = root.querySelector<HTMLElement>('[data-dates-error]')!;
  const summary = root.querySelector<HTMLElement>('[data-selection]')!;
  const confirmedDates = root.querySelector<HTMLUListElement>('[data-confirmed-dates]')!;
  const confirmedName = root.querySelector<HTMLElement>('[data-confirmed-name]')!;
  const steps = [...root.querySelectorAll<HTMLElement>('[data-step]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const drafts = new Map<string, Selection>();
  const dateList = new Intl.ListFormat('es-ES');
  const unavailableText = 'Ninguna de estas fechas';

  let currentStep: Step = 1;

  function showStep(step: Step) {
    root.dataset.direction = step < currentStep ? 'backward' : 'forward';
    currentStep = step;
    for (const item of steps) {
      const current = Number(item.dataset.step);
      if (current === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.toggleAttribute('data-complete', current < step);
    }
    for (const panel of panels) panel.hidden = Number(panel.dataset.panel) !== step;
    panels[step - 1].querySelector('h2')?.focus();

    if (step === 3) {
      const seal = panels[2]?.querySelector<HTMLElement>('.seal');
      const rect = seal?.getBoundingClientRect();
      const originX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const originY = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.4;
      (window as Window & { __triggerChristmasBurst?: (x?: number, y?: number) => void })
        .__triggerChristmasBurst?.(originX, originY);
    }
  }

  function showError(element: HTMLElement, message = '') {
    element.hidden = !message;
    element.textContent = message;
  }

  function getSelectedPerson() {
    const selected = personInputs.find((input) => input.checked);
    if (!selected) return null;
    return {
      id: selected.value,
      name: selected.dataset.personName ?? selected.value,
      input: selected,
    };
  }

  function syncVotedNotice() {
    const selected = getSelectedPerson();
    const hasVoted = selected?.input.dataset.voted === 'true';
    votedNotice.hidden = !hasVoted;
    if (hasVoted && selected) votedName.textContent = selected.name;
    next.classList.toggle('button--primary', !hasVoted);
    next.classList.toggle('button--outline', hasVoted);
    next.textContent = hasVoted ? 'Modificar mi disponibilidad' : 'Continuar';
  }

  function readSelection(): Selection {
    return {
      dateIds: dateInputs.filter((input) => input.checked).map((input) => input.value),
      unavailable: none.checked,
    };
  }

  function updateSummary() {
    const { dateIds, unavailable } = readSelection();
    if (unavailable) summary.textContent = `${unavailableText} te viene bien.`;
    else if (dateIds.length) summary.textContent = `Has seleccionado ${dateList.format(dateIds.map(shortDate))}.`;
    else summary.textContent = 'Aún no has seleccionado fechas.';
  }

  dateFields.addEventListener('change', (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.target === none && none.checked) {
      for (const input of dateInputs) input.checked = false;
    } else if (event.target !== none && event.target.checked) {
      none.checked = false;
    }
    const selectedPerson = getSelectedPerson();
    if (selectedPerson) drafts.set(selectedPerson.id, readSelection());
    showError(datesError);
    updateSummary();
  });

  personFields.addEventListener('change', () => {
    showError(personError);
    syncVotedNotice();
  });
  personForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (next.disabled) return;
    const selectedPerson = getSelectedPerson();
    if (!selectedPerson) {
      showError(personError, 'Selecciona quién eres para continuar.');
      personInputs[0]?.focus();
      return;
    }
    const personId = selectedPerson.id;
    showError(personError);
    next.disabled = personFields.disabled = true;
    next.textContent = 'Cargando…';
    try {
      let selection = drafts.get(personId);
      if (!selection) {
        const vote = await requestVote(
          `/api/disponibilidad?persona=${encodeURIComponent(personId)}`,
          'No hemos podido cargar tu disponibilidad. Vuelve a intentarlo.',
        );
        if (vote) selectedPerson.input.dataset.voted = 'true';
        selection = { dateIds: vote?.dateIds ?? [], unavailable: vote?.dateIds.length === 0 };
        drafts.set(personId, selection);
      }
      for (const input of dateInputs) input.checked = selection.dateIds.includes(input.value);
      none.checked = selection.unavailable;
      showError(datesError);
      updateSummary();
      showStep(2);
    } catch (error) {
      showError(personError, (error as Error).message);
    } finally {
      next.disabled = personFields.disabled = false;
      syncVotedNotice();
    }
  });

  back.addEventListener('click', () => {
    syncVotedNotice();
    showStep(1);
  });
  edit.addEventListener('click', () => showStep(2));

  datesForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    const { dateIds, unavailable } = readSelection();
    if (!dateIds.length && !unavailable) {
      showError(datesError, 'Selecciona una fecha o marca que ninguna te viene bien.');
      dateInputs[0]?.focus();
      return;
    }
    const selectedPerson = getSelectedPerson();
    if (!selectedPerson) {
      showStep(1);
      return;
    }
    const personId = selectedPerson.id;
    const errorMessage = 'No hemos podido guardar tu disponibilidad. Vuelve a intentarlo.';
    showError(datesError);
    save.disabled = back.disabled = dateFields.disabled = true;
    save.textContent = 'Guardando…';
    try {
      const vote = await requestVote('/api/disponibilidad', errorMessage, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personId, dateIds }),
      });
      if (!vote || vote.personId !== personId) throw new Error(errorMessage);
      selectedPerson.input.dataset.voted = 'true';
      syncVotedNotice();

      confirmedName.textContent = selectedPerson.name;
      const labels = vote.dateIds.length ? vote.dateIds.map(shortDate) : [unavailableText];
      confirmedDates.replaceChildren(...labels.map((label) => {
        const item = document.createElement('li');
        item.textContent = label;
        return item;
      }));
      showStep(3);
    } catch (error) {
      showError(datesError, (error as Error).message);
    } finally {
      save.disabled = back.disabled = dateFields.disabled = false;
      save.textContent = 'Confirmar mi disponibilidad';
    }
  });

  next.disabled = false;
  syncVotedNotice();
}
