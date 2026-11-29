import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMyDataExport,
  readMessageText,
  type DataExportAccount,
} from '../src/utils/dataExport';

const account: DataExportAccount = {
  name: 'Amina Bello Musa',
  role: 'student',
  status: 'approved',
  studentId: 'UG21/CS/1001',
  staffId: '',
  department: 'Computer Science',
  level: '300',
  email: 'amina@example.com',
  phone: '',
  graduationYear: 2027,
  alumni: false,
  joinedAt: '2026-09-01T00:00:00.000Z',
};

test('message text is read out of the stored envelope', () => {
  assert.equal(
    readMessageText('__GSU_META__:{"__gsu":1,"text":"See you at 10"}'),
    'See you at 10',
  );
  assert.equal(readMessageText('plain legacy message'), 'plain legacy message');
});

test('messages without text fall back to a plain label', () => {
  assert.equal(readMessageText('__GSU_META__:{"__gsu":1}', 'image'), '[photo]');
  assert.equal(readMessageText('', 'audio'), '[voice note]');
  assert.equal(readMessageText('__GSU_META__:{"__gsu":1}', 'pdf', 'notes.pdf'), '[file] notes.pdf');
  assert.equal(readMessageText('__GSU_META__:not json'), '[message with no text]');
});

test('the export counts each section and keeps the account details', () => {
  const data = buildMyDataExport({
    account,
    notices: [
      {
        title: 'Test move',
        body: 'Room changed',
        audience: 'Level 300',
        status: 'approved',
        postedAt: '2026-11-01T00:00:00.000Z',
        decidedBy: '',
        decidedAt: '',
        declineReason: '',
      },
    ],
    materials: [
      {
        title: 'Past questions',
        courseCode: 'CSC301',
        department: 'Computer Science',
        level: '300',
        fileType: 'application/pdf',
        downloads: 4,
        uploadedAt: '2026-10-01T00:00:00.000Z',
        fileUrl: 'https://example.com/file.pdf',
      },
    ],
    messages: [
      { chat: 'CSC 300', sentAt: '2026-11-02T00:00:00.000Z', text: 'Hello' },
      { chat: 'CSC 300', sentAt: '2026-11-03T00:00:00.000Z', text: '[photo]' },
    ],
    generatedAt: '2026-11-23T12:00:00.000Z',
  });

  assert.deepEqual(data.counts, { notices: 1, materials: 1, messages: 2 });
  assert.equal(data.account.studentId, 'UG21/CS/1001');
  assert.equal(data.generatedAt, '2026-11-23T12:00:00.000Z');
  assert.match(data.note, /Photos, voice notes, documents and verification files are not included/);
});
