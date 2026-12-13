export function HomeIcon(props) {
    return (
        <svg className="nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <path
                d="M4 9.75 12 3.25l8 6.5v9.5a1.5 1.5 0 0 1-1.5 1.5H15v-6.5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6.5H5.5A1.5 1.5 0 0 1 4 19.25v-9.5Z"
                stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
        </svg>
    );
}

export function WheelIcon(props) {
    return (
        <svg className="nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <circle cx="12" cy="10" r="7" stroke="currentColor" strokeWidth="1.5"/>
            <circle cx="12" cy="10" r="2" stroke="currentColor" strokeWidth="1.5"/>
            <path
                d="M12 8V3M13.9 9.38 18.66 7.84M13.18 11.62 16.11 15.66M10.82 11.62 7.89 15.66M10.1 9.38 5.34 7.84"
                stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M12 19.25 13.75 21.25h-3.5Z" fill="currentColor" stroke="currentColor"
                  strokeWidth="1" strokeLinejoin="round"/>
        </svg>
    );
}

export function GridIcon(props) {
    return (
        <svg className="nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke="currentColor" strokeWidth="1.5"/>
            {/* the "next" cell */}
            <rect x="10.4" y="10.4" width="3.2" height="3.2" rx="0.8" fill="currentColor"/>
        </svg>
    );
}