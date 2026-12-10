
import { supabase } from './supabase.js';

const registerForm = document.getElementById('registerForm');
const message = document.getElementById('authMessage');

function showMessage(text, type = 'error') {
    message.textContent = text;
    message.className = `auth-message ${type}`;
}

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const fullName = document.getElementById('fullName')
        .value.trim();

    const studentId = document.getElementById('studentId')
        .value.trim();

    const email = document.getElementById('registerEmail')
        .value.trim().toLowerCase();

    const password = document.getElementById('registerPassword')
        .value;

    if (password.length < 6) {
        showMessage('Password must contain at least 6 characters.');
        return;
    }

    showMessage('Creating your account...', 'success');

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName,
                student_id: studentId
            }
        }
    });

    if (error) {
        showMessage(error.message);
        return;
    }

    if (data.session && data.user) {
        showMessage('Registration successful! Redirecting...', 'success');

        window.location.href = 'voter.html';
    } else {
        showMessage(
            'Registration submitted. Please check your email to confirm your account, then log in.',
            'success'
        );
    }
});
