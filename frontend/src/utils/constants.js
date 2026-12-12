export const PROJECT_TYPES = [
  'E-commerce Website',
  'College Management System',
  'Portfolio Website',
  'Food Delivery Application',
  'SaaS Web Application',
  'Mobile Application',
  'Corporate Website',
  'Custom Software',
];

export const EXAMPLE_REQUESTS = [
  {
    project_name: 'UrbanWear Storefront',
    project_type: 'E-commerce Website',
    project_description: 'B2C apparel online store launch',
    client_request:
      'We need a modern and attractive e-commerce website for our clothing brand. Customers should be able to sign up, browse a product catalog with search and filter by size, add to cart, and pay via Stripe or Razorpay. We also need an admin dashboard and email notifications. Make it very fast and user-friendly, and launch within 6 weeks with a budget of $4,500.',
  },
  {
    project_name: 'EduCampus ERP Portal',
    project_type: 'College Management System',
    project_description: 'Web portal for 2,000+ students and faculty',
    client_request:
      'Build a professional college management system web application with separate student portal, faculty dashboard, and admin panel. Faculty need attendance tracking and marks entry, and students need timetable viewing and PDF export for exam results. It must be very secure and easy to use, and we need it completed quickly.',
  },
  {
    project_name: 'Aarav Design Studio',
    project_type: 'Portfolio Website',
    project_description: 'Personal UX/UI designer showcase',
    client_request:
      'I want a clean, modern portfolio website with a minimalist layout and dark mode. It should include a project gallery with case studies, a resume download button, social links, and a contact form. Make it attractive and affordable, ready in 2 weeks.',
  },
  {
    project_name: 'QuickBite Local Delivery',
    project_type: 'Food Delivery Application',
    project_description: 'Hyperlocal food ordering platform',
    client_request:
      'We want a food delivery application for iOS and Android with restaurant listing, menu browsing, cart and checkout, and live GPS tracking for orders. Customers should get push notifications and pay with UPI or Stripe. Make it seamless, scalable, and similar to Zomato, delivered in 3 months.',
  },
];

export const DEFAULT_PROFILE = {
  name: 'Team INNOVENTURES',
  role: 'Product Architect',
  email: 'hello@briefready.dev',
  organization: 'INNOVENTURES Studio',
};

export function loadUserProfile() {
  try {
    const raw = localStorage.getItem('briefready_profile');
    return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveUserProfile(profile) {
  localStorage.setItem('briefready_profile', JSON.stringify(profile));
}

export function loadTheme() {
  return localStorage.getItem('briefready_theme') || 'light';
}

export function applyTheme(theme) {
  localStorage.setItem('briefready_theme', theme);
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}
