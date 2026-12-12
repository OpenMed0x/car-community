'use client';

import { useState } from 'react';
import { toast } from '@/lib/toast';

const CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '其他城市'];

export default function InquiryForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('北京');

  return (
    <div className="panel inquiry" id="inquiry" style={{ marginBottom: 16 }}>
      <h3>获取本地底价</h3>
      <div className="sub">提交后 3 家本地经销商会与你联系，全程免费</div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !phone.trim()) {
            toast('请填写称呼与手机号');
            return;
          }
          toast('询价已提交，当地 3 家经销商将联系你');
          setName('');
          setPhone('');
        }}
      >
        <div className="field">
          <label htmlFor="iqName">称呼</label>
          <input id="iqName" placeholder="怎么称呼你？" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="iqPhone">手机号</label>
          <input
            id="iqPhone"
            type="tel"
            placeholder="用于接收报价短信"
            inputMode="numeric"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="iqCity">所在城市</label>
          <select id="iqCity" value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary btn-block" type="submit" style={{ marginTop: 4 }}>
          提交询价
        </button>
        <div className="tip">提交即表示同意《隐私政策》。演示站点不会真实发送短信。</div>
      </form>
    </div>
  );
}
