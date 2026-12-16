"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";

const modes = {
  login: ["欢迎回来", "登录后，继续安排你的日程和待办。", "登录"],
  signup: ["注册账号", "使用邮箱创建你的个人工作台。", "注册"],
  forgot: ["找回密码", "输入注册邮箱，我们会发送重置密码的链接。", "发送重置邮件"],
  reset: ["设置新密码", "为你的账号设置一个新的登录密码。", "保存新密码"],
};
type Mode = keyof typeof modes;
const messages: Record<string, string> = {
  invalid_credentials: "邮箱或密码不正确，请重试。",
  email_not_confirmed: "请先点击邮箱里的确认链接，再登录。",
  user_already_exists: "该邮箱已注册，请登录或找回密码。",
  email_exists: "该邮箱已注册，请登录或找回密码。",
  weak_password: "密码强度不足，请使用更长、更复杂的密码。",
  same_password: "新密码不能与原密码相同。",
  signup_disabled: "当前未开放注册。",
  email_address_invalid: "请检查邮箱地址是否正确。",
  over_email_send_rate_limit: "邮件发送过于频繁，请稍后再试。",
  over_request_rate_limit: "操作过于频繁，请稍后再试。",
};

export default function AuthGate({ children }: { children: (session: Session) => ReactNode }) {
  const [session, setSession] = useState<Session | null>();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function change(next: Mode, message = "") {
    setMode(next);
    setPassword("");
    setRepeat("");
    setError("");
    setNotice(message);
  }

  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1));
    const query = new URLSearchParams(location.search);
    const expired = hash.has("error") || query.has("error");
    if (expired) {
      history.replaceState(history.state, "", location.pathname);

    }
    const { data } = supabase.auth.onAuthStateChange((event, current) => {
      if (expired && event === "INITIAL_SESSION") setError("邮件链接已失效，请重新申请或登录。");
      if (event === "PASSWORD_RECOVERY" && current) {
        change("reset");
      } else if (event === "SIGNED_OUT") {
        change("login");
      } else if (event === "INITIAL_SESSION" && current && sessionStorage.getItem("resetUser") === current.user.id) {
        change("reset");
      }
      setSession(current);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    if ((mode === "signup" || mode === "reset") && password !== repeat) {
      setError("两次输入的密码不一致。");
      return;
    }
    setBusy(true);
    const address = email.trim();
    const redirect = window.location.origin + "/";
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: redirect });
        if (error) throw error;
        change("login", "如果该邮箱已注册，请查收重置邮件，也可以检查垃圾邮件。");
      } else if (mode === "reset") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        sessionStorage.removeItem("resetUser");
        change("login");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: address, password, options: { emailRedirectTo: redirect },
        });
        if (error) throw error;
        if (!data.session) change("login", "请查收确认邮件并完成验证。已有账号可直接登录。");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
        change("login");
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      setError(messages[code] || (mode === "reset" ? "保存失败，请检查网络或重新申请重置链接。" : "操作失败，请检查网络后重试。"));
    } finally {
      setBusy(false);
    }
  }

  if (session === undefined) return <main className="grid min-h-screen place-items-center">正在加载…</main>;
  if (session && mode !== "reset") return <>{children(session)}</>;
  const [title, description, action] = modes[mode];
  const input = "mt-2 w-full rounded-xl border bg-white px-4 py-3 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
  const link = "font-medium text-blue-700 hover:underline";
  return (
    <main className="app-shell flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="surface-card relative w-full max-w-md rounded-[2rem] p-6 sm:p-9">
        <div className="mb-7 flex items-center gap-3 font-display text-lg">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-900 text-white">记</span>
          Calendar Todo
        </div>
        <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
        <p className="mb-6 mt-2 text-sm leading-6 text-slate-600">{description}</p>
        <fieldset disabled={busy} className="space-y-5 text-sm text-slate-700">
          {mode !== "reset" && <label className="block">邮箱
            <input className={input} type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          </label>}
          {mode !== "forgot" && <div>
            <div className="flex justify-between">
              <label htmlFor="password">{mode === "reset" ? "新密码" : "密码"}</label>
              {mode === "login" && <button type="button" className={link} onClick={() => change("forgot")}>忘记密码？</button>}
            </div>
            <input id="password" className={input} type="password" required minLength={mode === "login" ? 1 : 8}
              placeholder={mode === "login" ? "请输入密码" : "至少 8 位"} autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password} onChange={e => setPassword(e.target.value)} />
          </div>}
          {(mode === "signup" || mode === "reset") && <label className="block">确认密码
            <input className={input} type="password" required autoComplete="new-password" placeholder="再次输入密码" value={repeat} onChange={e => setRepeat(e.target.value)} />
          </label>}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {notice && <p role="status" className="text-emerald-800">{notice}</p>}
          <button className="w-full rounded-xl bg-slate-900 py-3.5 text-base font-medium text-white hover:bg-slate-800 disabled:opacity-60">
            {busy ? "处理中…" : action}
          </button>
          <div className="text-center">
            {mode === "login" ? <>还没有账号？ <button type="button" className={link} onClick={() => change("signup")}>立即注册</button></>
              : <button type="button" className={link} onClick={async () => {
                  if (mode === "reset") {
                    const { error } = await supabase.auth.signOut({ scope: "local" });
                    if (error) return setError("退出失败，请稍后重试。");
                  }
                  change("login");
                }}>返回登录</button>}
          </div>
        </fieldset>
      </form>
    </main>
  );
}
