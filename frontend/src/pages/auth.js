import { initAuthSession, login, register } from '../services/auth-service.js';

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const authError = document.getElementById('auth-error');

initAuthSession();

function showError(msg) {
    if (!authError) {
        return;
    }
    authError.textContent = msg;
    authError.classList.remove('hidden');
}

function hideError() {
    authError?.classList.add('hidden');
}

function activateLoginTab() {
    tabLogin?.classList.add('active');
    tabRegister?.classList.remove('active');
    loginForm?.classList.remove('hidden');
    registerForm?.classList.add('hidden');
    hideError();
}

function activateRegisterTab() {
    tabRegister?.classList.add('active');
    tabLogin?.classList.remove('active');
    registerForm?.classList.remove('hidden');
    loginForm?.classList.add('hidden');
    hideError();
}

tabLogin?.addEventListener('click', activateLoginTab);
tabRegister?.addEventListener('click', activateRegisterTab);

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('tab') === 'register' || window.location.hash === '#register') {
    activateRegisterTab();
}

loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
    }

    try {
        await login({
            login: document.getElementById('login-input')?.value.trim() || '',
            password: document.getElementById('login-password')?.value || ''
        });
        window.location.href = '/index.html';
    } catch (err) {
        showError(err.message || 'Ошибка входа');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
        }
    }
});

registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
    }

    try {
        await register({
            login: document.getElementById('reg-login')?.value.trim() || '',
            fio: document.getElementById('reg-fio')?.value.trim() || '',
            tel: document.getElementById('reg-tel')?.value.trim() || '',
            email: document.getElementById('reg-email')?.value.trim() || '',
            password: document.getElementById('reg-password')?.value || '',
            role: document.getElementById('reg-role')?.value || 'user'
        });
        window.location.href = '/index.html';
    } catch (err) {
        showError(err.message || 'Ошибка регистрации');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
        }
    }
});
