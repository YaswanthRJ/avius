import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        // Retrieve dark mode and token from localStorage
        const darkMode = localStorage.getItem('darkMode') === 'true';
        const token = localStorage.getItem('token');

        setIsDarkMode(darkMode);
        setIsLoggedIn(!!token);

        if (darkMode) {
            document.documentElement.classList.add('dark');
        }

        // Redirect to login if not logged in
        if (!token) {
            navigate('/');
        }
    }, [navigate]);

    const toggleDarkMode = () => {
        const html = document.documentElement;
        html.classList.toggle('dark');
        setIsDarkMode((prev) => {
            const newMode = !prev;
            localStorage.setItem('darkMode', newMode);
            return newMode;
        });
    };

    const handleLogout = () => {
        // Clear the token and redirect to home
        localStorage.removeItem('token');
        setIsLoggedIn(false);
        navigate('/');
    };

    return (
        <nav className="fixed top-0 left-0 w-full bg-white dark:bg-gray-900 shadow p-4 z-10">
            <div className="max-w-7xl mx-auto flex justify-between items-center">
                {/* Company Name */}
                <div className="text-xl font-bold text-gray-800 dark:text-gray-200">
                    Avius
                </div>

                <div className="flex items-center space-x-4">
                    {/* Logout Button */}
                    {isLoggedIn && (
                        <button
                            onClick={handleLogout}
                            className="text-gray-800 dark:text-gray-200 hover:underline"
                        >
                            Logout
                        </button>
                    )}

                    {/* Dark Mode Toggle */}
                    <button
                        onClick={toggleDarkMode}
                        className="p-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-full focus:outline-none"
                    >
                        {isDarkMode ? '☀️' : '🌙'}
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
