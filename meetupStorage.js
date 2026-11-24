import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@roadcrew/meetups/v1';
let pendingOperation = Promise.resolve();

function enqueue(operation) {
  const result = pendingOperation.then(operation);
  pendingOperation = result.then(() => undefined, () => undefined);
  return result;
}

function validateMeetups(meetups) {
  if (!Array.isArray(meetups)) throw new Error('Invalid saved meetups list.');
  const ids = new Set();
  for (const meetup of meetups) {
    if (
      !meetup || typeof meetup !== 'object' ||
      typeof meetup.id !== 'string' || !meetup.id.trim() || ids.has(meetup.id) ||
      typeof meetup.zona !== 'string' || !meetup.zona.trim() ||
      typeof meetup.llocSortida !== 'string' || !meetup.llocSortida.trim() ||
      typeof meetup.hora !== 'string' || !meetup.hora.trim() ||
      !['moto', 'cotxe'].includes(meetup.tipusVehicle) ||
      typeof meetup.isPublic !== 'boolean' ||
      !['self', 'sampleFriend', 'sampleUser'].includes(meetup.organizerKey) ||
      !Number.isInteger(meetup.limitAssistents) || meetup.limitAssistents < 2 || meetup.limitAssistents > 50 ||
      !Number.isInteger(meetup.assistents) || meetup.assistents < 0 || meetup.assistents > meetup.limitAssistents ||
      typeof meetup.requereixAprovacio !== 'boolean' ||
      !['cap', 'pendent', 'acceptat'].includes(meetup.estatUsuari) ||
      typeof meetup.isSample !== 'boolean'
    ) {
      throw new Error('Invalid saved meetup.');
    }
    ids.add(meetup.id);
  }
  return meetups;
}

export function loadMeetups() {
  return enqueue(async () => {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return stored === null ? null : validateMeetups(JSON.parse(stored));
  });
}

export function saveMeetups(meetups) {
  const serialized = JSON.stringify(validateMeetups(meetups));
  return enqueue(() => AsyncStorage.setItem(STORAGE_KEY, serialized));
}
