// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { useLearningPrefsStore } from '../useLearningPrefsStore';

describe('useLearningPrefsStore', () => {
  afterEach(() => {
    useLearningPrefsStore.getState().resetLearningPrefsForTests();
  });

  it('defaults showPhoneticHints to false and persists updates to localStorage', () => {
    expect(useLearningPrefsStore.getState().showPhoneticHints).toBe(false);

    useLearningPrefsStore.getState().setShowPhoneticHints(true);
    expect(useLearningPrefsStore.getState().showPhoneticHints).toBe(true);
    expect(window.localStorage.getItem('mythiko-show-phonetic-hints-v1')).toBe('true');

    useLearningPrefsStore.getState().toggleShowPhoneticHints();
    expect(useLearningPrefsStore.getState().showPhoneticHints).toBe(false);
    expect(window.localStorage.getItem('mythiko-show-phonetic-hints-v1')).toBe('false');
  });

  it('resets state and removes localStorage key cleanly', () => {
    useLearningPrefsStore.getState().setShowPhoneticHints(true);
    useLearningPrefsStore.getState().resetLearningPrefsForTests();
    expect(useLearningPrefsStore.getState().showPhoneticHints).toBe(false);
    expect(window.localStorage.getItem('mythiko-show-phonetic-hints-v1')).toBeNull();
  });
});
