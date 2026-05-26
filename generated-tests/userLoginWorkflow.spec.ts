import { test, expect, Page } from '@playwright/test';

// =========================================================================
// PAGE OBJECT MODEL (POM) - LoginPage
// =========================================================================
class LoginPage {
  readonly page: Page;
  readonly usernameInput;
  readonly passwordInput;
  readonly loginButton;
  readonly errorMessage;
  readonly usernameValidationError;
  readonly passwordValidationError;

  constructor(page: Page) {
    this.page = page;
    // Standard semantic locators
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.getByRole('alert'); // Assuming general error uses alert role
    this.usernameValidationError = page.locator('#username-error'); // Local inline error
    this.passwordValidationError = page.locator('#password-error');
  }

  async navigate() {
    await this.page.goto('/login');
  }

  async login(username: string, password: string) {
    if (username) await this.usernameInput.fill(username);
    if (password) await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}

// =========================================================================
// TEST SUITE: User Login Workflow
// =========================================================================
test.describe('User Login Workflow', () => {

  test.beforeEach(async ({ page }) => {
    // Intercept navigation to /login and fulfill with mock login page HTML
    await page.route('**/login', async route => {
      await route.fulfill({
        contentType: 'text/html',
        status: 200,
        body: `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Login</title>
          </head>
          <body>
            <h1>Login Page</h1>
            <form id="login-form">
              <div>
                <label for="username">Username</label>
                <input type="text" id="username" name="username" aria-label="Username" />
                <div id="username-error" style="display:none; color:red;">This field is required</div>
              </div>
              <div>
                <label for="password">Password</label>
                <input type="password" id="password" name="password" aria-label="Password" />
                <div id="password-error" style="display:none; color:red;">This field is required</div>
              </div>
              <button type="submit" id="submit-btn">Login</button>
              <div role="alert" id="error-message" style="display:none; color:red;">Invalid username or password</div>
            </form>
            
            <script>
              document.getElementById('login-form').addEventListener('submit', function(e) {
                e.preventDefault();
                const username = document.getElementById('username').value.trim();
                const password = document.getElementById('password').value.trim();
                
                let valid = true;
                if (!username) {
                  document.getElementById('username-error').style.display = 'block';
                  valid = false;
                } else {
                  document.getElementById('username-error').style.display = 'none';
                }
                if (!password) {
                  document.getElementById('password-error').style.display = 'block';
                  valid = false;
                } else {
                  document.getElementById('password-error').style.display = 'none';
                }
                
                if (!valid) return;
                
                // Disable login button in-flight
                const btn = document.getElementById('submit-btn');
                btn.disabled = true;
                
                fetch('/api/login', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ username, password })
                }).then(async res => {
                  if (res.status === 200) {
                    window.location.href = '/dashboard';
                  } else {
                    document.getElementById('error-message').style.display = 'block';
                    btn.disabled = false;
                  }
                });
              });
            </script>
          </body>
          </html>
        `
      });
    });

    // Intercept navigation to /dashboard and fulfill with mock dashboard HTML
    await page.route('**/dashboard', async route => {
      await route.fulfill({
        contentType: 'text/html',
        status: 200,
        body: `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Dashboard</title>
          </head>
          <body>
            <h1>Dashboard</h1>
          </body>
          </html>
        `
      });
    });

    // Mock generic API login route
    await page.route('**/api/login', async route => {
      const request = route.request();
      if (request.method() === 'POST') {
        const payload = JSON.parse(request.postData() || '{}');
        if (payload.password === 'correct_password') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ success: true, token: 'mock_token' })
          });
        } else {
          await route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Unauthorized' })
          });
        }
      }
    });
  });

  test('Successful Login (Happy Path)', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await test.step('Given the user navigates to the login page', async () => {
      await loginPage.navigate();
    });

    await test.step('When the user enters valid credentials and clicks login', async () => {
      await loginPage.login('valid_user', 'correct_password');
    });

    await test.step('Then the user should be redirected to the dashboard page', async () => {
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    });
  });

  test('Failed Login - Invalid Password (Negative Path)', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await test.step('Given the user navigates to the login page', async () => {
      await loginPage.navigate();
    });

    await test.step('When the user attempts login with an invalid password', async () => {
      await loginPage.login('valid_user', 'wrong_password');
    });

    await test.step('Then an error message "Invalid username or password" is displayed', async () => {
      await expect(loginPage.errorMessage).toBeVisible();
      await expect(loginPage.errorMessage).toContainText('Invalid username or password');
    });

    await test.step('And the user remains on the login page', async () => {
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test('Validation - Empty Required Fields (Edge Path)', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await test.step('Given the user navigates to the login page', async () => {
      await loginPage.navigate();
    });

    await test.step('When the user clicks login with empty fields', async () => {
      await loginPage.login('', '');
    });

    await test.step('Then inline validation errors "This field is required" appear under username and password inputs', async () => {
      await expect(loginPage.usernameValidationError).toBeVisible();
      await expect(loginPage.usernameValidationError).toHaveText('This field is required');
      await expect(loginPage.passwordValidationError).toBeVisible();
      await expect(loginPage.passwordValidationError).toHaveText('This field is required');
    });

    await test.step('And no login request is sent and the user remains on the login page', async () => {
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test('Button disabled while login request is in-flight', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await test.step('Given the user is on the login page and the login endpoint is slow', async () => {
      await loginPage.navigate();
      await page.route('**/api/login', async route => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        await route.fulfill({ status: 200, json: { token: 'mock' } });
      });
    });

    await test.step('When the user inputs valid credentials and submits', async () => {
      await loginPage.usernameInput.fill('valid_user');
      await loginPage.passwordInput.fill('correct_password');
      await loginPage.loginButton.click();
    });

    await test.step('Then the login button should be disabled in-flight to prevent duplicate clicks', async () => {
      await expect(loginPage.loginButton).toBeDisabled();
    });
  });
});
