export type MenuItem = {
  id: string;
  name: string;
  href?: string;
  children?: MenuItem[];
  /** When set, renders a visual group header above this item in the sidebar */
  divider?: string;
  /** Lucide icon name string */
  icon?: string;
  /** Whether this collapsible section starts collapsed (before user preference is stored) */
  defaultCollapsed?: boolean;
  /** Mega-menu teaser text (public header) */
  description?: string;
  /** Mega-menu image URL (public header) */
  imageUrl?: string;
};

export type MenuData = {
  [key: string]: MenuItem[];
};



export const menuData: MenuData = {
  landing: [
    { id: "home", name: "Home", href: "/" },
  ],
  default: [
    { id: "home", name: "Home", href: "/" },
  ],
  shop: [
    { id: "shop-home", name: "Shop", href: "/shop" },
    { id: "shop-about-me", name: "Über Mich", href: "/about-me" },
    { id: "shop-blog", name: "Blog", href: "/blog" },
    { id: "shop-contact", name: "Kontakt", href: "/contact" },
  ],
  admin: [
    /* ── Übersicht ── */
    { id: "admin-dashboard", name: "Dashboard", href: "/admin", divider: "Übersicht", icon: "LayoutDashboard" },
    { id: "admin-analytics", name: "Analyse", href: "/admin/analytics", icon: "BarChart3" },

    /* ── Inhalte ── */
    { id: "admin-seiten", name: "Seiten", divider: "Inhalte", href: "/admin/seiten", icon: "FileText" },
    {
      id: "admin-pagebuilder", name: "Erweitert", icon: "Layers", defaultCollapsed: true,
      children: [
        { id: "admin-editor-page", name: "Page Builder", href: "/admin/pagebuilder", icon: "Layers" },
        { id: "admin-editor-props", name: "Prop Manager", href: "/admin/pagebuilder/props", icon: "SlidersHorizontal" },
        { id: "admin-editor-component", name: "Komponenten", href: "/admin/components", icon: "Component" },
        { id: "admin-seo-pages", name: "SEO-Manager", href: "/admin/seo", icon: "Search" },
        { id: "admin-redirects", name: "Weiterleitungen", href: "/admin/redirects", icon: "ArrowRightLeft" },
      ],
    },
    {
      id: "admin-blog", name: "Blog", icon: "BookOpen", defaultCollapsed: true,
      children: [
        { id: "admin-blog-list", name: "Beiträge", href: "/admin/blog", icon: "List" },
        { id: "admin-blog-new", name: "Neuer Beitrag", href: "/admin/blog/new", icon: "Plus" },
      ],
    },
    { id: "admin-media-library", name: "Mediathek", href: "/admin/media", icon: "Image" },
    { id: "admin-testimonials-list", name: "Testimonials", href: "/admin/testimonials", icon: "Star" },
    { id: "admin-mcp", name: "Schnittstellen", href: "/admin/mcp", icon: "Plug" },
    {
      id: "admin-qr-codes", name: "QR-Codes", icon: "QrCode", defaultCollapsed: true,
      children: [
        { id: "admin-qr-codes-list", name: "Alle Codes", href: "/admin/qr-codes", icon: "List" },
        { id: "admin-qr-codes-new", name: "Neuer Code", href: "/admin/qr-codes/new", icon: "Plus" },
        { id: "admin-qr-codes-batch", name: "Batch erstellen", href: "/admin/qr-codes/batch", icon: "Layers" },
        { id: "admin-qr-codes-analytics", name: "Statistik", href: "/admin/qr-codes/analytics", icon: "BarChart3" },
      ],
    },

    { id: "admin-quiz", name: "Quiz", href: "/admin/quiz", divider: "Interaktion", icon: "ListChecks" },

    /* ── Kunden & Services ── */
    // Der Divider bleibt an „Termine": `kunden` ist standardmäßig aus, und ein
    // Divider auf einem ausgeblendeten Eintrag nähme die Überschrift der ganzen
    // Gruppe mit.
    {
      id: "admin-termine", name: "Termine", divider: "Kunden & Services", icon: "CalendarDays",
      children: [
        { id: "admin-termine-services", name: "Services", href: "/admin/termine/services", icon: "Briefcase" },
        { id: "admin-termine-slots", name: "Slots", href: "/admin/termine/slots", icon: "Clock" },
        { id: "admin-termine-calendar", name: "Kalender", href: "/admin/termine/calendar", icon: "Calendar" },
        { id: "admin-termine-bookings", name: "Buchungen", href: "/admin/termine/bookings", icon: "BookOpen" },
        { id: "admin-termine-keys", name: "Codes & Keys", href: "/admin/termine/keys", icon: "KeyRound" },
      ],
    },
    {
      id: "admin-events", name: "Events", icon: "Trophy",
      children: [
        { id: "admin-events-list", name: "Alle Events", href: "/admin/events", icon: "List" },
        { id: "admin-events-payments", name: "Zahlungen", href: "/admin/events/payments", icon: "CreditCard" },
      ],
    },
    { id: "admin-kunden", name: "Kunden", href: "/admin/kunden", icon: "Users" },
    /* ── Shop ── */
    {
      id: "admin-shop", name: "Shop", divider: "Shop", icon: "ShoppingCart", defaultCollapsed: true,
      children: [
        // /admin/shop ist selbst die Produktliste — keine eigene Index-Route.
        { id: "admin-shop-products", name: "Produkte", href: "/admin/shop", icon: "Package" },
        { id: "admin-shop-orders", name: "Bestellungen", href: "/admin/shop/orders", icon: "Receipt" },
        { id: "admin-shop-discounts", name: "Rabattcodes", href: "/admin/shop/discounts", icon: "Tag" },
      ],
    },

    /* ── Kommunikation ── */
    {
      id: "admin-contact", name: "Kontakt", divider: "Kommunikation", icon: "MessageSquare",
      children: [
        { id: "admin-contact-overview", name: "Übersicht", href: "/admin/contact", icon: "LayoutGrid" },
        { id: "admin-contact-tickets", name: "Offene Tickets", href: "/admin/contact/tickets", icon: "Ticket" },
        { id: "admin-contact-forms", name: "Formular-Vorlagen", href: "/admin/contact/forms", icon: "FileInput" },
        { id: "admin-contact-send", name: "Nachricht senden", href: "/admin/contact/send", icon: "Send" },
      ],
    },
    { id: "admin-newsletter", name: "Newsletter", href: "/admin/newsletter", icon: "Mail" },

    /* ── System ── */
    {
      id: "admin-users", name: "Benutzer", divider: "System", icon: "Users",
      children: [
        { id: "admin-users-view", name: "Alle Benutzer", href: "/admin/users", icon: "Users" },
        { id: "admin-users-add", name: "Benutzer anlegen", href: "/admin/users/add", icon: "UserPlus" },
        { id: "admin-users-roles", name: "Rollen", href: "/admin/users/roles", icon: "Shield" },
      ],
    },
    {
      id: "admin-navigation", name: "Navigation", icon: "Menu", defaultCollapsed: true,
      children: [
        { id: "admin-nav-items", name: "Menüpunkte", href: "/admin/navigation", icon: "List" },
        { id: "admin-nav-navbar", name: "Navbar", href: "/admin/navigation/navbar", icon: "PanelTop" },
        { id: "admin-nav-footer", name: "Footer", href: "/admin/navigation/footer", icon: "PanelBottom" },
        { id: "admin-nav-categories", name: "Seitenkategorien", href: "/admin/categories", icon: "FolderOpen" },
      ],
    },
    { id: "admin-security", name: "Sicherheit", href: "/admin/security", icon: "ShieldAlert" },
    { id: "admin-bugs-list", name: "Bug Tracker", href: "/admin/bugs", icon: "Bug" },
    { id: "admin-legal-pages", name: "Rechtliches", href: "/admin/legal", icon: "Scale" },
    { id: "admin-docs-main", name: "Dokumentation", href: "/admin/docs", icon: "BookMarked" },
    {
      id: "admin-settings", name: "Einstellungen", icon: "Settings", defaultCollapsed: true,
      children: [
        { id: "admin-settings-modules", name: "Module", href: "/admin/settings/modules", icon: "Puzzle" },
        { id: "admin-settings-email", name: "E-Mail", href: "/admin/settings/email", icon: "AtSign" },
        { id: "admin-settings-integrations", name: "Integrationen", href: "/admin/settings/integrations", icon: "Link2" },
        { id: "admin-settings-theme", name: "Theme", href: "/admin/settings/theme", icon: "Palette" },
        { id: "admin-settings-appearance", name: "Cookie-Banner", href: "/admin/settings/appearance", icon: "Cookie" },
        { id: "admin-settings-code", name: "Code & CSS", href: "/admin/settings/code", icon: "Code2" },
        { id: "admin-settings-data", name: "Daten", href: "/admin/settings/data", icon: "Database" },
      ],
    },
  ],
};

export const adminMenuData: MenuItem[] = menuData.admin;
