import { createContext, useState, useContext, ReactNode } from 'react';
import { Snackbar, Alert } from '@mui/material';
import type { AlertColor } from '@mui/material';

// Define what our context will expose to the rest of the app
interface NotificationContextType {
    // severity can be: 'success' | 'info' | 'warning' | 'error'
    notify: (message: string, severity?: AlertColor) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [severity, setSeverity] = useState<AlertColor>('success');

    // This is the function other components will call
    const notify = (newMessage: string, newSeverity: AlertColor = 'success') => {
        setMessage(newMessage);
        setSeverity(newSeverity);
        setOpen(true);
    };

    // Automatically close the notification after 3 seconds
    const handleClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
        if (reason === 'clickaway') return; // Don't close if they just click somewhere else on the screen
        setOpen(false);
    };

    return (
        <NotificationContext.Provider value={{ notify }}>
            {children}

            {/* The Global UI Component */}
            <Snackbar
                open={open}
                autoHideDuration={3000}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} // Position it at bottom center
            >
                <Alert onClose={handleClose} severity={severity} sx={{ width: '100%', boxShadow: 3 }}>
                    {message}
                </Alert>
            </Snackbar>
        </NotificationContext.Provider>
    );
};

// Custom hook for easy access
export const useNotification = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotification must be used within a NotificationProvider');
    }
    return context;
};