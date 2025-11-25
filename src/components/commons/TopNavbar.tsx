'use client';

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { userSessionService } from "../../lib/services/userSession";
import { TokenManager } from "../../lib/utils/tokenManager";
import HeaderAvatar from "../header-avatar";

export default function TopNavbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userInitials, setUserInitials] = useState("");

    useEffect(() => {
        // Check if user is logged in
        const checkAuth = () => {
            try {
                // Check both user data and token - must be valid
                const user = userSessionService.getCurrentUser();
                const token = TokenManager.getAccessToken();
                
                // Validate user object has required fields
                const hasValidUser = user && 
                    typeof user === 'object' && 
                    user.id && 
                    typeof user.id === 'string' &&
                    user.id !== 'undefined' &&
                    user.id.trim() !== '';
                
                // Validate token exists and is not empty
                const hasValidToken = token && 
                    typeof token === 'string' && 
                    token.trim() !== '' &&
                    token !== 'undefined';
                
                // Check if token is expired
                const isTokenValid = hasValidToken && !TokenManager.isTokenExpired();
                
                // User is only considered logged in if both user data AND valid (non-expired) token exist
                if (hasValidUser && isTokenValid) {
                    setIsLoggedIn(true);
                    // Generate initials from user's full name
                    if (user.full_name && typeof user.full_name === 'string') {
                        const names = user.full_name.trim().split(/\s+/);
                        if (names.length >= 2) {
                            setUserInitials(`${names[0][0]}${names[1][0]}`.toUpperCase());
                        } else if (names.length === 1 && names[0].length >= 2) {
                            setUserInitials(`${names[0][0]}${names[0][1]}`.toUpperCase());
                        } else if (names.length === 1 && names[0].length > 0) {
                            setUserInitials(names[0][0].toUpperCase());
                        } else {
                            setUserInitials("U");
                        }
                    } else if (user.email && typeof user.email === 'string') {
                        // Fallback to email initials
                        setUserInitials(user.email.substring(0, 2).toUpperCase());
                    } else {
                        setUserInitials("U");
                    }
                } else {
                    setIsLoggedIn(false);
                    setUserInitials("");
                }
            } catch (error) {
                // If any error, assume not logged in
                console.warn('Auth check failed:', error);
                setIsLoggedIn(false);
                setUserInitials("");
            }
        };

        // Initial check
        checkAuth();

        // Listen for storage changes (login/logout from other tabs)
        const handleStorageChange = (e: StorageEvent) => {
            if (
                e.key === 'exora:access_token' || 
                e.key === 'exora:refresh_token' ||
                e.key?.includes('user') ||
                e.key === 'scholarship-agent:user' ||
                e.key === 'scholarship-agent:session'
            ) {
                checkAuth();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        
        // Also listen for custom events (for same-tab changes)
        const handleCustomStorage = () => checkAuth();
        window.addEventListener('auth-change', handleCustomStorage);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('auth-change', handleCustomStorage);
        };
    }, []);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Close menu on route change or scroll
    useEffect(() => {
        if (menuOpen) {
            const closeMenu = () => setMenuOpen(false);
            window.addEventListener("resize", closeMenu);
            window.addEventListener("scroll", closeMenu);
            return () => {
                window.removeEventListener("resize", closeMenu);
                window.removeEventListener("scroll", closeMenu);
            };
        }
    }, [menuOpen]);

    const navLinks = [
        { name: "Home", href: "/" },
        { name: "Demo", href: "/demo" },
        { name: "F&Q", href: "#faq" },
    ];

    return (
        <nav className="w-screen md:w-full bg-black flex flex-col items-center relative justify-center text-white px-4 sm:px-6 py-4 sm:py-6 z-50">
            <div className={`transition-all duration-300 ${scrolled ? "fixed top-0  text-white" : "fixed top-3 sm:top-5 text-white" } flex w-full sm:w-3/4 max-w-7xl items-center px-4 sm:px-5 z-50 sm:rounded-full`}
                style={{
                    backdropFilter: scrolled ? "blur(8px)" : "none",
                }}>
                <div className="flex items-center h-12 sm:h-16 mr-2">
                    <Link href="/" className="flex items-center space-x-2 font-bold text-xl text-[#a78bfa]">
                        <span className="tracking-wide">Ξxora</span>
                    </Link>
                </div>

                <ul className="hidden sm:flex flex-1 justify-end items-center space-x-6 md:space-x-8 text-sm font-semibold">
                    {navLinks.map((tab) => {
                        const isActive = pathname === tab.href;
                        return (
                            <li key={tab.name}>
                                <Link
                                    href={tab.href}
                                    className={`relative transition-colors duration-300 ${
                                        isActive
                                            ? "text-[#a78bfa] after:absolute after:left-0 after:-bottom-1 after:w-full after:h-0.5 after:bg-[#a78bfa] after:rounded-full"
                                            : "text-white hover:text-[#a78bfa]"
                                    }`}
                                    style={{
                                        fontWeight: 600,
                                    }}
                                >
                                    {tab.name}
                                </Link>
                            </li>
                        );
                    })}
                    <li>
                        {isLoggedIn ? (
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => router.push("/dashboard")}
                                    className="text-white hover:text-[#a78bfa] transition-colors text-sm font-semibold"
                                >
                                    Dashboard
                                </button>
                                <HeaderAvatar initials={userInitials} />
                            </div>
                        ) : (
                            <Link
                                href="/login"
                                className="bg-[#ffffff] hover:bg-[#ffffff] text-black px-4 py-2 rounded-md font-semibold transition-all"
                            >
                                Login
                            </Link>
                        )}
                    </li>
                </ul>

                <button
                    className="sm:hidden flex flex-col justify-center items-center w-10 h-10 focus:outline-none ml-auto"
                    aria-label="Toggle menu"
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    <span
                        className={`block w-6 h-0.5 bg-current transition-all duration-300 ${
                            menuOpen ? "rotate-45 translate-y-1.5" : ""
                        }`}
                    />
                    <span
                        className={`block w-6 h-0.5 bg-current my-1 transition-all duration-300 ${
                            menuOpen ? "opacity-0" : ""
                        }`}
                    />
                    <span
                        className={`block w-6 h-0.5 bg-current transition-all duration-300 ${
                            menuOpen ? "-rotate-45 -translate-y-1.5" : ""
                        }`}
                    />
                </button>

                <div
                    className={`sm:hidden fixed top-0 left-0 w-full h-full bg-black bg-opacity-60 z-40 transition-opacity duration-300 ${
                        menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
                    onClick={() => setMenuOpen(false)}
                >
                    <ul
                        className={`absolute right-4 top-16 bg-gradient-to-br from-[#3b0764] via-[#7c3aed] to-[#a78bfa] text-white rounded-xl shadow-lg py-6 px-8 flex flex-col space-y-6 text-base font-semibold min-w-[180px] transition-transform duration-300 ${
                            menuOpen ? "translate-y-0" : "-translate-y-8"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {navLinks.map((tab) => {
                            const isActive = pathname === tab.href;
                            return (
                                <li key={tab.name}>
                                    <Link
                                        href={tab.href}
                                        className={`relative transition-colors duration-300 ${
                                            isActive
                                                ? "text-[#a78bfa] after:absolute after:left-0 after:-bottom-1 after:w-full after:h-0.5 after:bg-[#a78bfa] after:rounded-full"
                                                : "text-white hover:text-[#a78bfa]"
                                        }`}
                                        style={{
                                            fontWeight: 600,
                                        }}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        {tab.name}
                                    </Link>
                                </li>
                            );
                        })}
                        <li>
                            {isLoggedIn ? (
                                <div className="flex flex-col gap-3">
                                    <button
                                        onClick={() => {
                                            router.push("/dashboard");
                                            setMenuOpen(false);
                                        }}
                                        className="bg-gradient-to-r from-[#7c3aed] to-[#a78bfa] hover:from-[#6d28d9] hover:to-[#8b5cf6] text-white px-4 py-2 rounded-full font-semibold transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/25"
                                    >
                                        Dashboard
                                    </button>
                                    <div className="flex items-center gap-2 pt-2 border-t border-white/20">
                                        <HeaderAvatar initials={userInitials} />
                                        <span className="text-sm text-white/80">
                                            {userSessionService.getCurrentUser()?.full_name || "User"}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <Link
                                    href="/login"
                                    className="bg-gradient-to-r from-[#7c3aed] to-[#a78bfa] hover:from-[#6d28d9] hover:to-[#8b5cf6] text-white px-4 py-2 rounded-full font-semibold transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/25 inline-block"
                                    onClick={() => setMenuOpen(false)}
                                >
                                    Login
                                </Link>
                            )}
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    );
}