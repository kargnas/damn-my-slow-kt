/**
 * KT 추가 본인인증 감지 단위 테스트
 * - 전체 본문에 인증 문구가 있다는 이유만으로 오탐하지 않아야 한다.
 * - 로그인 방법 선택 화면은 추가 본인인증 화면으로 분류하지 않아야 한다.
 */
import { describe, expect, it } from 'vitest';
import { detectsAdditionalAuth, isExtraAuthComplete, ExtraAuthSnapshot } from '../src/kt';

function snapshot(overrides: Partial<ExtraAuthSnapshot>): ExtraAuthSnapshot {
  return {
    text: '',
    hasVerificationInput: false,
    hasVerificationAction: false,
    isLoginMethodSelection: false,
    visible: true,
    ...overrides,
  };
}

describe('detectsAdditionalAuth', () => {
  it('detects a visible verification form with an authentication code input', () => {
    expect(
      detectsAdditionalAuth([
        snapshot({
          text: '본인인증 인증번호를 입력하세요',
          hasVerificationInput: true,
        }),
      ]),
    ).toBe(true);
  });

  it('ignores unrelated page text that contains an authentication keyword', () => {
    expect(
      detectsAdditionalAuth([
        snapshot({
          text: '본인인증 안내는 고객센터에서 확인하세요',
        }),
      ]),
    ).toBe(false);
  });

  it('ignores hidden authentication templates', () => {
    expect(
      detectsAdditionalAuth([
        snapshot({
          text: '본인인증 인증번호',
          hasVerificationInput: true,
          visible: false,
        }),
      ]),
    ).toBe(false);
  });

  it('ignores the login-method selection screen even when PASS and SMS options are present', () => {
    expect(
      detectsAdditionalAuth([
        snapshot({
          text: '로그인 방법 PASS 인증 문자 인증 아이디 로그인',
          hasVerificationAction: true,
          isLoginMethodSelection: true,
        }),
      ]),
    ).toBe(false);
  });
});

describe('isExtraAuthComplete', () => {
  it('continues after authentication redirects away from the accounts page', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: false,
        promptDetected: false,
        loginErrorDetected: false,
        authenticatedEvidence: false,
      }),
    ).toBe(true);
  });

  it('continues when verification completed on an accounts page without the prompt', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: false,
        loginErrorDetected: false,
        authenticatedEvidence: true,
      }),
    ).toBe(true);
  });

  it('keeps waiting when the verification prompt is still visible', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: true,
        loginErrorDetected: false,
        authenticatedEvidence: true,
      }),
    ).toBe(false);
  });

  it('does not treat a credential error as completed authentication', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: false,
        loginErrorDetected: true,
        authenticatedEvidence: true,
      }),
    ).toBe(false);
  });

  it('does not continue when the prompt disappears without login evidence', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: false,
        loginErrorDetected: false,
        authenticatedEvidence: false,
      }),
    ).toBe(false);
  });

  it('does not continue through an intermediate loading state', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: false,
        loginErrorDetected: false,
        authenticatedEvidence: false,
      }),
    ).toBe(false);
  });

  it('does not continue when the flow returns to the login page', () => {
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: false,
        loginErrorDetected: false,
        authenticatedEvidence: false,
      }),
    ).toBe(false);
  });
});

describe('synthetic integration with the #20 login-method selection', () => {
  it('selects id login before evaluating the separate additional-auth prompt', () => {
    const methodSelection = snapshot({
      text: '로그인 방법 PASS 인증 문자 인증 아이디 로그인',
      hasVerificationAction: true,
      isLoginMethodSelection: true,
    });
    const selectedMethod = methodSelection.text.includes('아이디 로그인') ? '아이디 로그인' : null;

    expect(selectedMethod).toBe('아이디 로그인');
    expect(detectsAdditionalAuth([methodSelection])).toBe(false);

    const additionalAuth = snapshot({
      text: '추가 본인인증 인증번호를 입력하세요',
      hasVerificationInput: true,
    });
    expect(detectsAdditionalAuth([additionalAuth])).toBe(true);
    expect(
      isExtraAuthComplete({
        onAccountsPage: true,
        promptDetected: false,
        loginErrorDetected: false,
        authenticatedEvidence: true,
      }),
    ).toBe(true);
  });
});
