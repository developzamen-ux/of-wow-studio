export const routes = {
  installment: { id: '1573714062', label: 'تقسيط الشدات', title: 'تقسيط شدات ببجي', slug: 'تقسيط-شدات-ببجي', note: 'تُشحن لحسابك بالآيدي' },
  direct: { id: '1381114388', label: 'نشحنها لك', title: 'شدات ببجي نشحنها لك', slug: 'شدات-ببجي-نشحنها-لك', note: 'شحن مباشر لحسابك بالآيدي' },
  codes: { id: '1044187667', label: 'أكواد ببجي', title: 'أكواد ببجي', slug: 'أكواد-ببجي', note: 'كود تشحنه بنفسك' },
  popularity: { id: '742342933', label: 'شعبية ببجي', title: 'شعبية ببجي', slug: 'شعبية-ببجي', note: 'شعبية داخل اللعبة، وليست شدات' },
} as const;
export type Mode = keyof typeof routes;
export const modes = Object.keys(routes) as Mode[];
export const categoryUrl = (m:Mode) => `/${routes[m].slug}/c${routes[m].id}`;
export const modeFor = (p:string) => modes.find(m=>p.replace(/\/$/,'').endsWith(`/c${routes[m].id}`));
export function internalStoreUrl(input: string | undefined) {
  if (!input) return '/';
  try {
    const parsed = new URL(input);
    if (parsed.origin === 'https://devstore.salla.design' && /^(\/of-wow-preview)(\/|$)/.test(parsed.pathname)) {
      const p = parsed.pathname.slice('/of-wow-preview'.length) || '/';
      if (p === '/logout' || p.startsWith('/checkout')) return input;
      const m = modeFor(p);
      return (m ? categoryUrl(m) : p) + parsed.search + parsed.hash;
    }
  } catch { /* already relative */ }
  return input;
}

export const packs = [
  {
    "key": "325",
    "amount": "325",
    "title": "325 شدة ببجي تقسيط",
    "img": "https://cdn.salla.sa/eEmzO/80f6eba2-b003-4c07-956e-6ed671ceacad-1000x948-9Jxqn0oQFGtC85WlgY6tB47ELAIDPtdpnJBqBopB.png"
  },
  {
    "key": "8100",
    "amount": "8,100",
    "title": "8,100 شدة ببجي تقسيط",
    "img": "https://cdn.salla.sa/eEmzO/84996670-c4a6-4c9b-b36d-ee4b4489c360-1000x948-btIoU8P9LVTDvVtr7FapKjJzrqPGW4PICuc8CpP8.png"
  },
  {
    "key": "16200",
    "amount": "16,200",
    "title": "16,200 شدة ببجي تقسيط",
    "img": "https://cdn.salla.sa/eEmzO/57c5c498-9c14-432f-b15a-8dd530d79a55-1000x948-CDaLATz7Eer697NUcbvUTuHXQkPO7PUteJMsMr8v.png"
  },
  {
    "key": "24300",
    "amount": "24,300",
    "title": "24,300 شدة ببجي تقسيط",
    "img": "https://cdn.salla.sa/eEmzO/1f0e3daf-cba8-4fb7-b7ce-a71ee86be970-1000x948-zu6uPjg7u89QMLbnNZKl2VxbtrQYh1DVahCeQXwS.png"
  },
  {
    "key": "pop",
    "amount": "50,000",
    "title": "50,000 شعبية ببجي",
    "img": "https://cdn.salla.sa/eEmzO/aa352c9e-e613-4f9d-85f7-ebbe5cf11764-1000x1000-LJGBovF1D7r8DOYtXEba2pgR3xrm5G8hv0HyQGAw.png"
  },
  {
    "key": "code-60",
    "amount": "60",
    "title": "60 شدة ببجي كود",
    "img": "https://cdn.salla.sa/eEmzO/f33f777c-8ad6-4969-9f0f-dc3d319525f9-1000x948-Fhhdgt5tUbFca69gRUtDahHMnoIcQ8dgzcHsCQzL.png"
  },
  {
    "key": "code-325",
    "amount": "325",
    "title": "325 شدة ببجي كود",
    "img": "https://cdn.salla.sa/eEmzO/0c064627-ee62-4879-942b-31e60a9f26be-1000x948-qcc38InDwn1dXGI0Tomaa7UXV1evNpWCNkNLFX4B.png"
  },
  {
    "key": "code-660",
    "amount": "660",
    "title": "660 شدة ببجي كود",
    "img": "https://cdn.salla.sa/eEmzO/a7b6c2f5-816f-4256-9b0f-dce56395805a-1000x948-PjIfK4WnJL2jNzw9Vowyky1c8d9tl0fz5JbXdOeR.png"
  },
  {
    "key": "direct-60",
    "amount": "60",
    "title": "60 شدة ببجي شحن مباشر",
    "img": "https://cdn.salla.sa/eEmzO/abb950de-dbfe-400f-8ba2-02a6c600564f-1000x948-KmBvp6AuNtwV6Z3F27O2F7Dl12QE4PLBrNeG3LIu.png"
  },
  {
    "key": "direct-325",
    "amount": "325",
    "title": "325 شدة ببجي شحن مباشر",
    "img": "https://cdn.salla.sa/eEmzO/c1ae358d-e626-4478-813f-6ca357316d07-1000x948-qzD2ndzZPIxlyjSccnSUQuhkaDmZAclHGIGgORc0.png"
  },
  {
    "key": "direct-660",
    "amount": "660",
    "title": "660 شدة ببجي شحن مباشر",
    "img": "https://cdn.salla.sa/eEmzO/a264ca7a-cf42-42cc-84a2-e870f8d3acf2-1000x948-B4KQWOjUj3dtvVvzMCdQgT2bkfkXMi8kbLIk6WE8.png"
  }
];
