export const ROOM_CODE_LENGTH = 4;
export const ROOM_CODE_HELP = 'Rumskoden har fyra tecken – den står på TV:n.';

/** Det man skriver i kodrutan: versaler, inga mellanslag, högst fyra tecken. */
export const roomCodeInput = (raw: string) => raw.replace(/\s/g, '').toUpperCase().slice(0, ROOM_CODE_LENGTH);

/** Meddelandet om koden inte är hel, annars tomt. */
export const roomCodeError = (code: string) => (code.length === ROOM_CODE_LENGTH ? '' : ROOM_CODE_HELP);
