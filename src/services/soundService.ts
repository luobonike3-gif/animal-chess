import { Howl } from 'howler';
import { Animal } from '../types';

// Standard SFX
export const moveSound = new Howl({
  src: ['https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'],
  volume: 0.5,
});

export const captureSound = new Howl({
  src: ['https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'],
  volume: 0.6,
});

export const winSound = new Howl({
  src: ['https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'],
  volume: 0.7,
});

export const selectSound = new Howl({
  src: ['https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3'],
  volume: 0.3,
});

export const clickSound = new Howl({
  src: ['https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'],
  volume: 0.2,
});

export const bgm = new Howl({
  src: ['https://assets.mixkit.co/music/preview/mixkit-dreamy-jungle-adventure-529.mp3'],
  volume: 0.5,
  loop: true,
  html5: true, // Better for long tracks
});

// Animal specific sounds (using public URLs where possible, or fallbacks)
const animalSounds: Record<Animal, Howl> = {
  [Animal.Rat]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/mouse-squeak-1.mp3'], volume: 0.4 }),
  [Animal.Cat]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/cat-meow-1.mp3'], volume: 0.4 }),
  [Animal.Dog]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/dog-bark-1.mp3'], volume: 0.4 }),
  [Animal.Wolf]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/wolf-howl-1.mp3'], volume: 0.5 }),
  [Animal.Leopard]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/leopard-growl-1.mp3'], volume: 0.5 }),
  [Animal.Tiger]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/tiger-roar-1.mp3'], volume: 0.6 }),
  [Animal.Lion]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/lion-roar-1.mp3'], volume: 0.6 }),
  [Animal.Elephant]: new Howl({ src: ['https://www.soundjay.com/nature/sounds/elephant-trumpet-1.mp3'], volume: 0.6 }),
};

// Fallback to speech synthesis if sound fails to load or for a more consistent experience
export const playAnimalSound = (animal: Animal, name: string) => {
  const sound = animalSounds[animal];
  if (sound && sound.state() === 'loaded') {
    sound.play();
  } else {
    // Fallback to speech synthesis
    const utterance = new SpeechSynthesisUtterance(name);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.8;
    window.speechSynthesis.speak(utterance);
  }
};
