import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { auth, errorText, post, useResource } from './api';
import type { User } from './api';
import { Brand, Issue } from './Shared';

export function Login() {
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const user = useResource<User>(auth.get() ? '/user/me' : null);
  const requested = query.get('next');
  const next = requested && /^\/app(?:[/?]|$)/.test(requested) ? requested : '/app';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const credentials = { username: String(form.get('username')).trim(), password: String(form.get('password')) };
    setBusy(true);
    setError('');
    try {
      if (register) {
        await post('/auth/register', {
          ...credentials,
          nickname: String(form.get('nickname')).trim(),
          phone: String(form.get('phone')).trim(),
          email: String(form.get('email')).trim(),
        });
      }
      const result = await post<{ token: string }>('/auth/login', credentials);
      auth.set(result.token);
      navigate(next, { replace: true });
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  if (user.data) return <Navigate to={next} replace />;

  return (
    <main className="ml-root ml-classic ml-login">
      <div className="ml-container ml-login-header"><Brand /><Link to="/">返回首页</Link></div>
      <div className="ml-login-main">
        <div className="ml-login-card ml-card">
          <h1>{register ? '创建账号' : '欢迎回来'}</h1>
          <p>{register ? '创建账号后，即可保存自己的练习记录。' : '登录后继续英语拼写练习。'}</p>
          <form onSubmit={submit} className="ml-form">
            <label>用户名<input name="username" autoComplete="username" maxLength={64} required /></label>
            {register && <label>昵称<input name="nickname" maxLength={64} required /></label>}
            <label>密码<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 6 : undefined} maxLength={72} required /></label>
            {register && <>
              <label>手机号<input name="phone" type="tel" autoComplete="tel" maxLength={32} required /></label>
              <label>邮箱<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
            </>}
            {error && <Issue message={error} />}
            <button type="submit" className="ml-button" disabled={busy}>{busy ? '请稍候…' : register ? '创建账号并登录' : '登录'}</button>
          </form>
          <button className="ml-text-button" type="button" disabled={busy} onClick={() => {
            setRegister(value => !value);
            setError('');
          }}>{register ? '已有账号，去登录' : '还没有账号？现在注册'}</button>
        </div>
        <div className="ml-login-image" aria-hidden="true" />
      </div>
    </main>
  );
}
