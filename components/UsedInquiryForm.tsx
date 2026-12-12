'use client';

import { useState } from 'react';
import { toast } from '@/lib/toast';

export default function UsedInquiryForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  return (
    <form
      className="panel side-card inquiry"
      id="udForm"
      style={{ marginBottom: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !phone.trim()) {
          toast('请填写称呼与手机号');
          return;
        }
        toast('预约看车已提交，经销商会尽快联系你');
        setName('');
        setPhone('');
      }}
    >
      <h3>预约看车</h3>
      <div className="sub">留下联系方式，经销商会与你确认看车时间</div>
      <div className="field">
        <label htmlFor="udName">称呼</label>
        <input id="udName" placeholder="怎么称呼你？" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="udPhone">手机号</label>
        <input
          id="udPhone"
          type="tel"
          placeholder="用于接收看车确认"
          inputMode="numeric"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <button className="btn btn-primary btn-block" type="submit" style={{ marginTop: 4 }}>
        提交预约
      </button>
      <div className="tip">演示站点：表单不会真实提交，也不会发送短信。</div>
    </form>
  );
}
