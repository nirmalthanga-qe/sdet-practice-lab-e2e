import { type Locator, type Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class AuthPage extends BasePage {
  readonly loginHeading: Locator;
  readonly loginEmailInput: Locator;
  readonly loginPasswordInput: Locator;
  readonly registerHeading: Locator;
  readonly registerNameInput: Locator;
  readonly registerEmailInput: Locator;
  readonly registerPasswordInput: Locator;
  readonly registerConfirmPasswordInput: Locator;
  readonly showPasswordsButton: Locator;

  constructor(page: Page) {
    super(page);
    this.loginHeading = page.locator('#login-title');
    this.loginEmailInput = page.locator('#login-email');
    this.loginPasswordInput = page.locator('#login-password');
    this.registerHeading = page.locator('#register-title');
    this.registerNameInput = page.locator('#register-name');
    this.registerEmailInput = page.locator('#register-email');
    this.registerPasswordInput = page.locator('#register-password');
    this.registerConfirmPasswordInput = page.locator(
      '#register-confirm-password'
    );
    this.showPasswordsButton = page.getByRole('button', {
      name: /Show passwords|Hide passwords/i,
    });
  }

  async gotoLogin(): Promise<void> {
    await this.page.goto('/login');
    await expect(this.loginHeading).toBeVisible();
  }

  async gotoRegister(): Promise<void> {
    await this.page.goto('/register');
    await expect(this.registerHeading).toBeVisible();
  }
}
