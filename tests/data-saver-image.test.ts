import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseImageSource,
  DATA_SAVER_IMAGE_WIDTH,
  sizedGoogleAvatarUrl,
} from '../src/lib/dataSaverImage';

const ORIGINAL = 'https://media.gsuconnect.com/chat-media/u/photo.jpg';
const THUMB = 'https://media.gsuconnect.com/chat-media/u/photo-thumb.jpg';

test('Lite Mode serves the 480px thumbnail with NO 1080w srcSet candidate', () => {
  const choice = chooseImageSource({ src: ORIGINAL, thumbUrl: THUMB, lite: true, displayWidth: 390 });
  assert.equal(choice.src, THUMB);
  // A DPR-3 phone given `sizes="100vw"` would otherwise pick the 1080w original.
  assert.equal(choice.srcSet, undefined);
  assert.equal(choice.sizes, undefined);
  assert.equal(DATA_SAVER_IMAGE_WIDTH, 480);
});

test('avatar-sized slots (<=128px) use thumbnails even when Lite Mode is off', () => {
  const choice = chooseImageSource({ src: ORIGINAL, thumbUrl: THUMB, lite: false, displayWidth: 40 });
  assert.equal(choice.src, THUMB);
  assert.equal(choice.srcSet, undefined);
});

test('normal full-width browsing still offers both 480w and 1080w', () => {
  const choice = chooseImageSource({ src: ORIGINAL, thumbUrl: THUMB, lite: false, displayWidth: 480 });
  assert.equal(choice.src, THUMB);
  assert.equal(choice.srcSet, `${THUMB} 480w, ${ORIGINAL} 1080w`);
  assert.match(choice.sizes ?? '', /480px/);
});

test('URLs without a recorded thumbnail never get a guessed -thumb.jpg path', () => {
  for (const lite of [true, false]) {
    const choice = chooseImageSource({
      src: 'https://wctkyqydjoepgmlhfsiw.supabase.co/storage/v1/object/sign/chat-media/private.jpg?token=abc',
      thumbUrl: null,
      lite,
      displayWidth: 390,
    });
    assert.match(choice.src, /supabase\.co\/storage\/v1\/object\/sign/);
    assert.equal(choice.srcSet, undefined);
  }
});

test('data: and blob: URLs are never rewritten', () => {
  for (const src of ['blob:https://gsuconnect.com/1234', 'data:image/png;base64,AAAA']) {
    assert.deepEqual(chooseImageSource({ src, thumbUrl: THUMB, lite: true }), { src });
  }
});

test('Google profile photos are resized to 96px for avatars and 480px in Lite Mode', () => {
  const google = 'https://lh3.googleusercontent.com/a/ACg8ocK=s400-c';
  assert.equal(sizedGoogleAvatarUrl(google, 96), 'https://lh3.googleusercontent.com/a/ACg8ocK=s96-c');
  assert.equal(sizedGoogleAvatarUrl(ORIGINAL, 96), null);
  assert.equal(
    chooseImageSource({ src: google, lite: false, displayWidth: 40 }).src,
    'https://lh3.googleusercontent.com/a/ACg8ocK=s96-c',
  );
  assert.equal(
    chooseImageSource({ src: google, lite: true, displayWidth: 480 }).src,
    'https://lh3.googleusercontent.com/a/ACg8ocK=s480-c',
  );
});
