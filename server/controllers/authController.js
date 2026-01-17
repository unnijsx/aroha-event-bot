exports.login = (req, res) => {
    const { email, password } = req.body;

    // Simple environment variable check
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPass = process.env.ADMIN_PASSWORD;

    if (email === adminEmail && password === adminPass) {
        // In a real app, sign a JWT here. 
        // For this simple usage, we return success and let frontend handle state.
        return res.json({ success: true, message: 'Login successful', user: { role: 'ADMIN', email } });
    }

    return res.status(401).json({ error: 'Invalid credentials' });
};
