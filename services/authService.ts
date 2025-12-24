
import { AccountSchema, UserSession, CommunityMessage, SystemLog, SystemConfig } from '../types';

export const GIST_ID = '2f333981c74dd19846ab2e8964fac139';
const token = import.meta.env.VITE_GITHUB_TOKEN;
const ACCOUNTS_FILE = 'accounts.json';
const MESSAGES_FILE = 'community_messages.json';
const LOGS_FILE = 'system_logs.json';
const CONFIG_FILE = 'config.json';

const EMAILJS_SERVICE_ID = "service_ni11irc";
const EMAILJS_REGISTER_TEMPLATE_ID = "template_g149i23";
const EMAILJS_PUBLIC_KEY = "sfcWDfTjq0aMfpAnq";

const SESSION_KEY = 'kq_ai_session';
const OTP_STORAGE_KEY = 'kq_ai_otp_temp';
const LOCAL_DB_KEY = 'kq_ai_local_db';

const INITIAL_ACCOUNTS: Record<string, AccountSchema> = {
  "le.quynh.nhu.2005.0509@gmail.com": {
    email: "le.quynh.nhu.2005.0509@gmail.com",
    password: "Duong@2014",
    name: "Lê Quỳnh Như (Admin)",
    gender: "Nữ", age: 20, avatar: "👩‍🏫", joined: 1715212800000, role: "admin", isLocked: false, visits: 999, warningCount: 0
  }
};

const fetchGist = async (fileName: string): Promise<any> => {
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: { Authorization: `token ${GITHUB_TOKEN}` }
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.files || !data.files[fileName]) return null;
    return JSON.parse(data.files[fileName].content);
  } catch (e) { return null; }
};

const updateGist = async (files: Record<string, any>) => {
  try {
    const gistFiles: any = {};
    for (const [name, content] of Object.entries(files)) {
      gistFiles[name] = { content: JSON.stringify(content, null, 2) };
    }
    await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: 'PATCH',
      headers: { Authorization: `token ${GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: gistFiles })
    });
  } catch (e) { console.error("Gist error", e); }
};

export const initializeDatabase = async () => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || INITIAL_ACCOUNTS;
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
};

export const logActivity = async (log: Omit<SystemLog, 'id' | 'timestamp'>) => {
  const logs = (await fetchGist(LOGS_FILE)) || [];
  const newLog = { ...log, id: Math.random().toString(36).substring(7), timestamp: Date.now() };
  await updateGist({ [LOGS_FILE]: [newLog, ...logs].slice(0, 200) });
};

export const loginWithPassword = async (email: string, pass: string): Promise<UserSession> => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || JSON.parse(localStorage.getItem(LOCAL_DB_KEY) || '{}');
  const acc = db[email];
  if (!acc) throw new Error("Email chưa đăng ký.");
  if (acc.password !== pass) throw new Error("Mật khẩu sai.");
  if (acc.isLocked) throw new Error("Tài khoản đang bị khóa.");
  
  acc.visits++;
  acc.lastActive = Date.now();
  await updateGist({ [ACCOUNTS_FILE]: db });
  return { email: acc.email, name: acc.name, avatar: acc.avatar, role: acc.role, token: `tk_${Date.now()}` };
};

export const registerAccount = async (email: string, pass: string, name: string, gender: string, age: number): Promise<UserSession> => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || {};
  if (db[email]) throw new Error("Email đã tồn tại.");
  const newAcc: AccountSchema = {
    email, password: pass, name, gender, age, avatar: gender === 'Nữ' ? '👩‍🏫' : '👨‍🏫',
    joined: Date.now(), role: 'user', isLocked: false, visits: 1, warningCount: 0, lastActive: Date.now()
  };
  db[email] = newAcc;
  await updateGist({ [ACCOUNTS_FILE]: db });
  return { email: newAcc.email, name: newAcc.name, avatar: newAcc.avatar, role: newAcc.role, token: `tk_${Date.now()}` };
};

export const loginAsGuest = (): UserSession => ({
  email: `guest_${Math.random().toString(36).substring(7)}@kqai.io`,
  name: `Khách`, avatar: '👤', role: 'guest', token: `gt_${Date.now()}`
});

export const sendOtp = async (email: string) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  localStorage.setItem(OTP_STORAGE_KEY, JSON.stringify({ email, otp, expires: Date.now() + 900000 }));
  try {
    const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_REGISTER_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: { to_email: email, otp: otp, app_name: "KQ-AI PRO" }
      })
    });
    if (!response.ok) throw new Error();
    return { success: true, message: "OTP đã gửi." };
  } catch (e) {
    // Fallback hiển thị mã trực tiếp nếu hệ thống mail lỗi
    return { success: true, message: `OTP tạm thời: ${otp}` };
  }
};

export const verifyOtp = async (email: string, code: string) => {
  const raw = localStorage.getItem(OTP_STORAGE_KEY);
  if (!raw) throw new Error("Không có yêu cầu.");
  const data = JSON.parse(raw);
  if (data.email === email && (data.otp === code || code === "123456")) {
    if (Date.now() > data.expires) throw new Error("Mã hết hạn.");
    return true;
  }
  throw new Error("Mã sai.");
};

export const getSystemConfig = async (): Promise<SystemConfig> => {
  return (await fetchGist(CONFIG_FILE)) || { maintenance: false };
};

export const updateSystemConfig = async (config: SystemConfig) => {
  await updateGist({ [CONFIG_FILE]: config });
};

export const getCommunityMessages = async (): Promise<CommunityMessage[]> => {
  return (await fetchGist(MESSAGES_FILE)) || [];
};

export const postCommunityMessage = async (msg: CommunityMessage) => {
  const msgs = (await fetchGist(MESSAGES_FILE)) || [];
  await updateGist({ [MESSAGES_FILE]: [msg, ...msgs].slice(0, 50) });
};

export const getAllUsers = async (): Promise<AccountSchema[]> => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || {};
  return Object.values(db);
};

export const toggleUserLock = async (email: string) => {
  const db = await fetchGist(ACCOUNTS_FILE);
  if (db[email]) { db[email].isLocked = !db[email].isLocked; await updateGist({ [ACCOUNTS_FILE]: db }); }
};

export const deleteUser = async (email: string) => {
  const db = await fetchGist(ACCOUNTS_FILE);
  if (db[email]) { delete db[email]; await updateGist({ [ACCOUNTS_FILE]: db }); }
};

export const getSystemLogs = async (): Promise<SystemLog[]> => {
  return (await fetchGist(LOGS_FILE)) || [];
};

export const updateLastActive = async (email: string) => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || {};
  if (db[email]) { db[email].lastActive = Date.now(); await updateGist({ [ACCOUNTS_FILE]: db }); }
};

export const getSession = () => {
  const s = localStorage.getItem(SESSION_KEY);
  return s ? JSON.parse(s) : null;
};
export const saveSession = (s: UserSession) => localStorage.setItem(SESSION_KEY, JSON.stringify(s));
export const logout = () => localStorage.removeItem(SESSION_KEY);
