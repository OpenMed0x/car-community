'use client';

import { useSyncExternalStore } from 'react';
import type { Reply, Topic } from './data';

/* =========================================================
   本地存储（收藏 / 对比 / 社区）
   - useSyncExternalStore 保证跨组件、跨页面同步
   - 服务端快照返回稳定空值，避免 hydration 不一致
   ========================================================= */

const EMPTY: never[] = [];

function readRaw<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

function writeRaw<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 忽略隐私模式下的写入失败 */
  }
}

interface Store<T> {
  subscribe: (cb: () => void) => () => void;
  get: () => T;
  getServer: () => T;
  set: (next: T) => void;
}

function createStore<T>(key: string, fallback: T, serverValue: T): Store<T> {
  let cache: T | null = null;
  const listeners = new Set<() => void>();

  return {
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    get() {
      if (cache === null) cache = readRaw(key, fallback);
      return cache;
    },
    getServer() {
      return serverValue;
    },
    set(next) {
      cache = next;
      writeRaw(key, next);
      listeners.forEach((cb) => cb());
    }
  };
}

const favStore = createStore<string[]>('ah_favs', [], EMPTY);
const cmpStore = createStore<string[]>('ah_cmp', [], EMPTY);
const postStore = createStore<Topic[]>('ah_community_posts', [], EMPTY);
const replyStore = createStore<Reply[]>('ah_community_replies', [], EMPTY);
const likeStore = createStore<string[]>('ah_community_likes', [], EMPTY);
const replyLikeStore = createStore<string[]>('ah_community_reply_likes', [], EMPTY);

/* ---------- 收藏 ---------- */
export function useFavorites() {
  const favs = useSyncExternalStore(favStore.subscribe, favStore.get, favStore.getServer);

  const toggle = (id: string) => {
    const i = favs.indexOf(id);
    const next = i === -1 ? [...favs, id] : favs.filter((x) => x !== id);
    favStore.set(next);
    return i === -1;
  };

  return { favs, toggle, isFav: (id: string) => favs.includes(id) };
}

/* ---------- 对比 ---------- */
export function useCompare() {
  const cmp = useSyncExternalStore(cmpStore.subscribe, cmpStore.get, cmpStore.getServer);

  const toggle = (id: string): 'added' | 'removed' | 'full' => {
    if (cmp.includes(id)) {
      cmpStore.set(cmp.filter((x) => x !== id));
      return 'removed';
    }
    if (cmp.length >= 3) return 'full';
    cmpStore.set([...cmp, id]);
    return 'added';
  };

  const clear = () => cmpStore.set([]);
  const remove = (id: string) => cmpStore.set(cmp.filter((x) => x !== id));

  return { cmp, toggle, clear, remove };
}

/* ---------- 社区 ---------- */
export function useCommunity() {
  const posts = useSyncExternalStore(postStore.subscribe, postStore.get, postStore.getServer);
  const replies = useSyncExternalStore(replyStore.subscribe, replyStore.get, replyStore.getServer);
  const likes = useSyncExternalStore(likeStore.subscribe, likeStore.get, likeStore.getServer);
  const replyLikes = useSyncExternalStore(replyLikeStore.subscribe, replyLikeStore.get, replyLikeStore.getServer);

  return {
    posts,
    replies,
    likes,
    replyLikes,
    addPost(post: Topic) {
      postStore.set([post, ...posts]);
    },
    addReply(reply: Reply) {
      replyStore.set([...replies, reply]);
    },
    toggleLike(id: string) {
      likeStore.set(likes.includes(id) ? likes.filter((x) => x !== id) : [...likes, id]);
    },
    toggleReplyLike(id: string) {
      replyLikeStore.set(replyLikes.includes(id) ? replyLikes.filter((x) => x !== id) : [...replyLikes, id]);
    }
  };
}

export interface LocalReply extends Reply {
  mine?: boolean;
}

/** 时间戳：2026-12-11 23:48 */
export function nowStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const PALETTE = ['#25489b', '#b12b28', '#0a6c74', '#5b3cc4', '#8a6d3b', '#0166b5', '#c8102e'];
