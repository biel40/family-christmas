import type { APIRoute } from 'astro';
import { isFamilyMember, isVote } from '../../lib/votes';
import { getVote, saveVote } from '../../server/vote-store';

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export const GET: APIRoute = async ({ url }) => {
  const personId = url.searchParams.get('persona');
  if (!isFamilyMember(personId)) {
    return json({ message: 'Selecciona un nombre de la lista.' }, 400);
  }
  try {
    return json({ vote: await getVote(personId) });
  } catch (error) {
    console.error('Error al consultar la disponibilidad:', error);
    return json({ message: 'No hemos podido cargar tu disponibilidad. Vuelve a intentarlo.' }, 503);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  const body: unknown = await request.json().catch(() => null);
  if (!isVote(body)) {
    return json({ message: 'Revisa tu nombre y las fechas seleccionadas.' }, 400);
  }
  try {
    return json({ vote: await saveVote(body) });
  } catch (error) {
    console.error('Error al guardar la disponibilidad:', error);
    return json({ message: 'No hemos podido guardar tu disponibilidad. Vuelve a intentarlo.' }, 503);
  }
};
