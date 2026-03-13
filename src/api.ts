import { Product, User, UserProfile } from "./types";

const API_BASE = "/api";

export const api = {
  auth: {
    register: (data: any) => fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(res => res.json()),
    
    login: (data: any) => fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(res => res.json()),
  },
  
  products: {
    list: (category?: string, search?: string): Promise<Product[]> => {
      const params = new URLSearchParams();
      if (category) params.append("category", category);
      if (search) params.append("search", search);
      return fetch(`${API_BASE}/products?${params.toString()}`).then(res => res.json());
    },
    get: (id: string): Promise<Product> => fetch(`${API_BASE}/products/${id}`).then(res => res.json()),
    create: (data: any) => fetch(`${API_BASE}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(res => res.json()),
  },
  
  users: {
    getProfile: (id: number): Promise<UserProfile> => fetch(`${API_BASE}/users/${id}`).then(res => res.json()),
    update: (id: number, data: any) => fetch(`${API_BASE}/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(res => res.json()),
  },
  
  upload: (files: File[]): Promise<{ urls?: string[], error?: string }> => {
    const formData = new FormData();
    files.forEach(file => formData.append("images", file));
    return fetch(`${API_BASE}/upload`, {
      method: "POST",
      body: formData
    }).then(async res => {
      const isJson = res.headers.get('content-type')?.includes('application/json');
      const data = isJson ? await res.json() : null;
      
      if (!res.ok) {
        return { error: data?.error || `Upload failed with status ${res.status}` };
      }
      return data;
    }).catch(err => ({ error: err.message || "Network error during upload" }));
  },
  
  orders: {
    create: (data: any) => fetch(`${API_BASE}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(res => res.json()),
  }
};
