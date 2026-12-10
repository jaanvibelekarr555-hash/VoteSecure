
import { supabase } from './supabase.js';

const loginForm = document.getElementById('loginForm');
const message = document.getElementById('authMessage');

const params = new URLSearchParams(window.location.search);
const requestedRole = params.get('role') === 'admin' ? 'admin' : 'voter';

// Display the correct login heading
document.getElementById('loginHeading').textContent =
    requestedRole === 'admin' ? 'Admin Login' : 'Voter Login';

document.getElementById('loginDescription').textContent =
    requestedRole === 'admin'
        ? 'Login using your administrator account.'
        : 'Login to access your voter account.';

function showMessage(text, type = 'error') {
    message.textContent = text;
    message.className = `auth-message ${type}`;
}

// Verify the user's actual database role
async function redirectUser(user) {
    const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

    if (error || !data) {
        showMessage('Unable to verify your account role.');
        await supabase.auth.signOut();
        return;
    }

    if (data.role !== requestedRole) {
        showMessage(
            `Access denied. This account is not registered as ${requestedRole}. Please use the correct login option.`
        );
        await supabase.auth.signOut();
        return;
    }

    if (data.role === 'admin') {
        window.location.href = 'admin.html';
    } else {
        window.location.href = 'voter.html';
    }
}

// LOGIN
loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('loginEmail')
        .value.trim().toLowerCase();

    const password = document.getElementById('loginPassword').value;

    showMessage('Logging in...', 'success');

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        showMessage(error.message);
        return;
    }

    await redirectUser(data.user);
});

// Check whether a user is already logged in
async function checkExistingSession() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        showMessage('Unable to check your login session.');
        return;
    }

    if (data.session) {
        await redirectUser(data.session.user);
    }
}

checkExistingSession();
