// WheelWise – database config. Only the public (anon) key belongs here.
window.WW_CONFIG = {
    supabaseUrl: "https://azjbxqslguijzjgdfrvb.supabase.co",
    supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6amJ4cXNsZ3VpanpqZ2RmcnZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MDQ4NDgsImV4cCI6MjExMzM4MDg0OH0.f5tGtNZ6F4xYoDSgQnrSMzxuBKXfIOoCdM9ALz1uM2w",
    // Edge function that answers chat questions from the catalogue (falls back to the local parser).
    chatEndpoint: "https://azjbxqslguijzjgdfrvb.supabase.co/functions/v1/chat",
    // Edge function that resolves a username or phone to the account email before sign-in.
    loginEndpoint: "https://azjbxqslguijzfgdfrvb.supabase.co/functions/v1/ww-auth",
    // Google sign-in is live (client configured in Supabase auth providers).
    googleEnabled: true,
    // Flip this to true to require an account before the quiz and results.
    requireAccount: false,
    // The Telegram bot users connect from their account page. Public by design:
    // it is only the bot's username, the token stays in the edge function's secrets.
    telegramBot: "WheelWiseEGBot"
};
