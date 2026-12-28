export interface NavLink {
  href: string;
  label: string;
}

export interface Collection {
  id: string;
  cat: 'Executive' | 'Weddings' | 'Evening';
  title: string;
  price: number;
  img: string;
  desc: string;
}

export interface FabricSwatch {
  name: string;
  hex: string;
  type: string;
}

export interface GuideItem {
  title: string;
  body: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  place: string;
}

export interface JournalArticle {
  id: string;
  cat: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  img: string;
  body: string[];
}
