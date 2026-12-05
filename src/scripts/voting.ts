import { menuOptions, type MenuId } from '../data/christmas';
import { shortDate } from '../lib/dates';
import { isMenuId, isVote, type Vote } from '../lib/votes';

const stepByPanel = { person: 1, choice: 2, dates: 3, menu: 3, confirmation: 4 } as const;
const dateList = new Intl.ListFormat('es-ES');
const unavailableText = 'Ninguna de estas fechas';
type Panel = keyof typeof stepByPanel;
type DateSelection = { dateIds: string[]; unavailable: boolean };

async function requestVote(errorMessage: string, personId: string, vote?: Vote): Promise<Vote | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const url = '/api/disponibilidad';
    const response = vote
      ? await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(vote),
          signal: controller.signal,
        })
      : await fetch(`${url}?persona=${encodeURIComponent(personId)}`, { signal: controller.signal });
    const result = await response.json();
    if (!response.ok || (result.vote !== null && (!isVote(result.vote) || result.vote.personId !== personId))) {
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
  const personFields = personForm.querySelector<HTMLFieldSetElement>('fieldset')!;
  const personError = personForm.querySelector<HTMLElement>('[role="alert"]')!;
  const next = personForm.querySelector<HTMLButtonElement>('[data-continue]')!;
  const datesForm = root.querySelector<HTMLFormElement>('[data-panel="dates"]')!;
  const menuForm = root.querySelector<HTMLFormElement>('[data-panel="menu"]')!;
  const dateInputs = [...datesForm.querySelectorAll<HTMLInputElement>('[name="fechas"]')];
  const none = datesForm.querySelector<HTMLInputElement>('[name="ninguna"]')!;
  const menuInputs = [...menuForm.querySelectorAll<HTMLInputElement>('[name="menu"]')];
  const summary = datesForm.querySelector<HTMLElement>('[data-selection]')!;
  const voterName = root.querySelector<HTMLElement>('[data-voter-name]')!;
  const datesStatus = root.querySelector<HTMLElement>('[data-dates-status]')!;
  const menuStatus = root.querySelector<HTMLElement>('[data-menu-status]')!;
  const openDates = root.querySelector<HTMLButtonElement>('[data-open-dates]')!;
  const openMenu = root.querySelector<HTMLButtonElement>('[data-open-menu]')!;
  const confirmedDates = root.querySelector<HTMLUListElement>('[data-confirmed-dates]')!;
  const confirmedMenu = root.querySelector<HTMLElement>('[data-confirmed-menu]')!;
  const confirmedMessage = root.querySelector<HTMLElement>('[data-confirmed-message]')!;
  const confirmedName = root.querySelector<HTMLElement>('[data-confirmed-name]')!;
  const steps = [...root.querySelectorAll<HTMLElement>('[data-step]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const dateDrafts = new Map<string, DateSelection>();
  const menuDrafts = new Map<string, MenuId>();

  let currentPanel: Panel = 'person';
  let personId = '';
  let savedVote: Vote | null = null;

  function showPanel(panelName: Panel) {
    const step = stepByPanel[panelName];
    root.dataset.direction = step < stepByPanel[currentPanel] ? 'backward' : 'forward';
    currentPanel = panelName;
    for (const item of steps) {
      const current = Number(item.dataset.step);
      if (current === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.toggleAttribute('data-complete', current < step);
    }
    for (const panel of panels) panel.hidden = panel.dataset.panel !== panelName;
    root.querySelector<HTMLElement>(`[data-panel="${panelName}"] h2`)?.focus();

    if (panelName === 'confirmation') {
      const rect = root.querySelector('.seal')?.getBoundingClientRect();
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

  function updateChoice() {
    const dateIds = savedVote?.dateIds;
    const menuName = menuOptions.find(({ id }) => id === savedVote?.menuId)?.name;
    datesStatus.textContent = dateIds ? (dateIds.length ? dateList.format(dateIds.map(shortDate)) : unavailableText) : 'Pendiente de votar';
    menuStatus.textContent = menuName ?? 'Pendiente de votar';
    if (menuName) menuStatus.lang = 'ca';
    else menuStatus.removeAttribute('lang');
    openDates.textContent = dateIds ? 'Modificar fechas' : 'Votar fechas';
    openMenu.textContent = menuName ? 'Cambiar menú' : 'Votar menú';
  }

  function readDates(): DateSelection {
    return {
      dateIds: dateInputs.filter((input) => input.checked).map((input) => input.value),
      unavailable: none.checked,
    };
  }

  function updateSummary({ dateIds, unavailable }: DateSelection) {
    if (unavailable) summary.textContent = `${unavailableText} te viene bien.`;
    else if (dateIds.length) summary.textContent = `Has seleccionado ${dateList.format(dateIds.map(shortDate))}.`;
    else summary.textContent = 'Aún no has seleccionado fechas.';
  }

  const datesError = datesForm.querySelector<HTMLElement>('[role="alert"]')!;
  const menuError = menuForm.querySelector<HTMLElement>('[role="alert"]')!;

  personFields.addEventListener('change', () => showError(personError));
  personForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (next.disabled) return;
    const selected = personFields.querySelector<HTMLInputElement>('[name="persona"]:checked');
    if (!selected) {
      showError(personError, 'Selecciona quién eres para continuar.');
      personFields.querySelector<HTMLInputElement>('[name="persona"]')?.focus();
      return;
    }

    showError(personError);
    next.disabled = personFields.disabled = true;
    next.textContent = 'Cargando…';
    try {
      savedVote = await requestVote('No hemos podido cargar tus votos. Vuelve a intentarlo.', selected.value);
      personId = selected.value;
      const name = selected.dataset.personName ?? selected.value;
      voterName.textContent = confirmedName.textContent = name;
      updateChoice();
      showPanel('choice');
    } catch (error) {
      showError(personError, (error as Error).message);
    } finally {
      next.disabled = personFields.disabled = false;
      next.textContent = 'Continuar';
    }
  });

  root.querySelector('[data-back-person]')?.addEventListener('click', () => showPanel('person'));
  for (const button of root.querySelectorAll('[data-return]')) {
    button.addEventListener('click', () => showPanel('choice'));
  }

  openDates.addEventListener('click', () => {
    const selection = dateDrafts.get(personId) ?? {
      dateIds: savedVote?.dateIds ?? [],
      unavailable: savedVote?.dateIds?.length === 0,
    };
    for (const input of dateInputs) input.checked = selection.dateIds.includes(input.value);
    none.checked = selection.unavailable;
    showError(datesError);
    updateSummary(selection);
    showPanel('dates');
  });

  openMenu.addEventListener('click', () => {
    const menuId = menuDrafts.get(personId) ?? savedVote?.menuId;
    for (const input of menuInputs) input.checked = input.value === menuId;
    showError(menuError);
    showPanel('menu');
  });

  datesForm.addEventListener('change', (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.target === none && none.checked) {
      for (const input of dateInputs) input.checked = false;
    } else if (event.target !== none && event.target.checked) {
      none.checked = false;
    }
    const selection = readDates();
    dateDrafts.set(personId, selection);
    updateSummary(selection);
    showError(datesError);
  });

  menuForm.addEventListener('change', (event) => {
    if (event.target instanceof HTMLInputElement && isMenuId(event.target.value)) {
      menuDrafts.set(personId, event.target.value);
      showError(menuError);
    }
  });

  async function submitVote(form: HTMLFormElement, errorElement: HTMLElement, vote: Vote) {
    const fieldset = form.querySelector('fieldset')!;
    const back = form.querySelector<HTMLButtonElement>('[data-return]')!;
    const save = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
    if (save.disabled) return;

    const saveLabel = save.textContent;
    const savingDates = vote.dateIds !== undefined;
    const errorMessage = savingDates
      ? 'No hemos podido guardar tus fechas. Vuelve a intentarlo.'
      : 'No hemos podido guardar tu menú. Vuelve a intentarlo.';
    showError(errorElement);
    save.disabled = back.disabled = fieldset.disabled = true;
    save.textContent = 'Guardando…';
    try {
      const response = await requestVote(errorMessage, vote.personId, vote);
      if (!response) throw new Error(errorMessage);

      if (savingDates) {
        const dates = response.dateIds;
        if (!dates) throw new Error(errorMessage);
        const labels = dates.length ? dates.map(shortDate) : [unavailableText];
        confirmedDates.replaceChildren(...labels.map((label) => {
          const item = document.createElement('li');
          item.textContent = label;
          return item;
        }));
        dateDrafts.delete(vote.personId);
      } else {
        const menu = menuOptions.find(({ id }) => id === response.menuId);
        if (!menu) throw new Error(errorMessage);
        confirmedMenu.querySelector('strong')!.textContent = menu.name;
        menuDrafts.delete(vote.personId);
      }

      savedVote = response;
      updateChoice();
      confirmedMessage.textContent = savingDates ? 'Tu disponibilidad se ha guardado.' : 'Tu menú se ha guardado.';
      confirmedDates.hidden = !savingDates;
      confirmedMenu.hidden = savingDates;
      showPanel('confirmation');
    } catch (error) {
      showError(errorElement, (error as Error).message);
    } finally {
      save.disabled = back.disabled = fieldset.disabled = false;
      save.textContent = saveLabel;
    }
  }

  datesForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const { dateIds, unavailable } = readDates();
    if (!dateIds.length && !unavailable) {
      showError(datesError, 'Selecciona una fecha o marca que ninguna te viene bien.');
      dateInputs[0]?.focus();
      return;
    }
    void submitVote(datesForm, datesError, { personId, dateIds });
  });

  menuForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const menuId = menuInputs.find((input) => input.checked)?.value;
    if (!isMenuId(menuId)) {
      showError(menuError, 'Elige Porçella o Xot para guardar tu menú.');
      menuInputs[0]?.focus();
      return;
    }
    void submitVote(menuForm, menuError, { personId, menuId });
  });

  next.disabled = false;
}
