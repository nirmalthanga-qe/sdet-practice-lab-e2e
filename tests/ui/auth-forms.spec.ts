import { test, expect } from '../../src/fixtures/testFixtures';

test.describe('Auth Forms UI @regression', () => {
  test('login page renders required fields and validation attributes', async ({
    authPage,
  }) => {
    await authPage.gotoLogin();

    await expect(authPage.loginEmailInput).toHaveAttribute('type', 'email');
    await expect(authPage.loginEmailInput).toHaveAttribute('required', '');
    await expect(authPage.loginPasswordInput).toHaveAttribute(
      'type',
      'password'
    );
    await expect(authPage.loginPasswordInput).toHaveAttribute('required', '');
  });

  test('register page toggles password visibility without submitting', async ({
    authPage,
  }) => {
    await authPage.gotoRegister();

    await authPage.registerPasswordInput.fill('PracticePass123!');
    await authPage.registerConfirmPasswordInput.fill('PracticePass123!');
    await expect(authPage.registerPasswordInput).toHaveAttribute(
      'type',
      'password'
    );

    await authPage.showPasswordsButton.click();
    await expect(authPage.registerPasswordInput).toHaveAttribute(
      'type',
      'text'
    );
    await expect(authPage.registerConfirmPasswordInput).toHaveAttribute(
      'type',
      'text'
    );
  });
});
