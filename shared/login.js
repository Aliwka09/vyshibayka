// Правила логина и пароля: одни и те же на телефоне и на сервере
export const cleanLogin = s => { const t = typeof s === 'string' ? s.normalize('NFKC').trim() : ''; return /^[\p{L}\p{N}_.-]{3,16}$/u.test(t) ? t : ''; };
export const loginKey = s => cleanLogin(s).toLowerCase().replace(/ё/g, 'е');
const EASY = ['123456', '1234567', '12345678', '123456789', '1234567890', 'qwerty', 'qwerty123', 'password', 'йцукен', 'пароль', '111111', '000000', '123123', '654321'];
// Пусто: пароль годится. Иначе: что не так
export const badPass = (p, l = '') => typeof p !== 'string' || p.length < 6 ? 'short' : p.length > 64 ? 'long' : EASY.includes(p.toLowerCase()) || /^(.)\1+$/u.test(p) || l && p.toLowerCase() === l.toLowerCase() ? 'easy' : '';
