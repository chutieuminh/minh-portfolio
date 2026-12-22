import type { AvailabilityStatus, InquiryStatus, Locale } from '@/types/domain';

export interface Dictionary {
  nav: {
    home: string;
    about: string;
    projects: string;
    experience: string;
    services: string;
    contact: string;
    downloadCv: string;
    admin: string;
    menu: string;
    close: string;
    skipToContent: string;
  };
  theme: {
    light: string;
    dark: string;
    toggle: string;
  };
  locale: {
    switchLabel: string;
  };
  availability: Record<AvailabilityStatus, string>;
  common: {
    viewProjects: string;
    contactMe: string;
    viewAll: string;
    viewCaseStudy: string;
    liveDemo: string;
    sourceCode: string;
    backToProjects: string;
    loading: string;
    retry: string;
    errorTitle: string;
    errorFallback: string;
    emptyState: string;
    clearFilters: string;
    placeholderNotice: string;
    notAvailable: string;
    updatedAt: string;
    views: string;
    downloads: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    search: string;
    all: string;
    status: string;
    actions: string;
    confirmDelete: string;
  };
  home: {
    portraitCaption: string;
    scrollIndicator: string;
    bentoEyebrow: string;
    bentoHeading: string;
    locationLabel: string;
    focusLabel: string;
    publishedProjectsLabel: string;
    techStackLabel: string;
    skillUnit: string;
    skillsUnit: string;
    languagesLabel: string;
    languagesValue: string;
    stackEyebrow: string;
    stackHeading: string;
    stackSubheading: string;
    featuredEyebrow: string;
    featuredHeading: string;
    featuredSubheading: string;
    experienceEyebrow: string;
    experienceHeading: string;
    servicesEyebrow: string;
    servicesHeading: string;
    servicesSubheading: string;
    githubEyebrow: string;
    githubHeading: string;
    githubFallbackTitle: string;
    githubRepos: string;
    githubFollowers: string;
    githubRecentCommits: string;
    githubOpenProfile: string;
    ctaEyebrow: string;
    ctaHeading: string;
    ctaBody: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  about: {
    eyebrow: string;
    heading: string;
    bioTitle: string;
    skillsTitle: string;
    educationTitle: string;
    certificationsTitle: string;
    verifyCredential: string;
    workingPrinciplesTitle: string;
    principles: Array<{ title: string; body: string }>;
  };
  projects: {
    eyebrow: string;
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    filterCategory: string;
    filterTech: string;
    layoutGrid: string;
    layoutList: string;
    featuredBadge: string;
    countLabel: string;
    noResultsTitle: string;
    noResultsBody: string;
    caseStudy: {
      overview: string;
      businessProblem: string;
      objectives: string;
      myRole: string;
      coreFeatures: string;
      technicalStack: string;
      systemArchitecture: string;
      challenges: string;
      solutions: string;
      screenshots: string;
      results: string;
      relatedProjects: string;
      year: string;
      category: string;
      role: string;
      links: string;
      noPublicLinks: string;
    };
  };
  experience: {
    eyebrow: string;
    heading: string;
    subheading: string;
    responsibilities: string;
    outcomes: string;
    educationEyebrow: string;
    certificationsEyebrow: string;
  };
  services: {
    eyebrow: string;
    heading: string;
    subheading: string;
    deliverables: string;
    process: string;
    requestService: string;
    pricingNote: string;
    workflowTitle: string;
    workflowSteps: Array<{ step: string; title: string; body: string }>;
  };
  contact: {
    eyebrow: string;
    heading: string;
    subheading: string;
    directChannels: string;
    responseNote: string;
    formTitle: string;
    tabs: {
      projectBrief: string;
      general: string;
    };
    fields: {
      fullName: string;
      fullNamePlaceholder: string;
      email: string;
      emailPlaceholder: string;
      phone: string;
      phonePlaceholder: string;
      service: string;
      servicePlaceholder: string;
      brief: string;
      briefPlaceholder: string;
      budget: string;
      budgetPlaceholder: string;
      budgetNote: string;
      timeline: string;
      timelinePlaceholder: string;
      attachments: string;
      attachmentsHint: string;
      privacyConsent: string;
    };
    submit: string;
    submitting: string;
    uploading: string;
    successTitle: string;
    successBody: string;
    sendAnother: string;
  };
  resume: {
    eyebrow: string;
    heading: string;
    subheading: string;
    selectLanguage: string;
    downloadPdf: string;
    printCv: string;
    versionLabel: string;
    publishedLabel: string;
    noPdfTitle: string;
    noPdfBody: string;
    previewTitle: string;
  };
  footer: {
    navigation: string;
    connect: string;
    legal: string;
    privacySummary: string;
    rights: string;
    backToTop: string;
  };
  crmStatus: Record<InquiryStatus, string>;
  admin: {
    brandTitle: string;
    brandSubtitle: string;
    signOut: string;
    backToSite: string;
    roleAdmin: string;
    collapseSidebar: string;
    expandSidebar: string;
    navGroups: {
      overview: string;
      crm: string;
      portfolio: string;
      profile: string;
      system: string;
    };
    nav: {
      dashboard: string;
      profile: string;
      projects: string;
      skills: string;
      experience: string;
      education: string;
      certifications: string;
      services: string;
      resume: string;
      customers: string;
      inquiries: string;
      media: string;
      seo: string;
      settings: string;
    };
    login: {
      eyebrow: string;
      title: string;
      subtitle: string;
      email: string;
      password: string;
      submit: string;
      signingIn: string;
      devHint: string;
    };
  };
}

export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      projects: 'Projects',
      experience: 'Experience',
      services: 'Services',
      contact: 'Contact',
      downloadCv: 'Download CV',
      admin: 'Admin',
      menu: 'Menu',
      close: 'Close',
      skipToContent: 'Skip to main content',
    },
    theme: {
      light: 'Light',
      dark: 'Dark',
      toggle: 'Toggle color theme',
    },
    locale: {
      switchLabel: 'Switch language',
    },
    availability: {
      open_to_work: 'Open to Work',
      available_for_freelance: 'Available for Freelance',
      busy: 'Currently Engaged',
      unavailable: 'Not Available',
    },
    common: {
      viewProjects: 'View Projects',
      contactMe: 'Contact',
      viewAll: 'View all',
      viewCaseStudy: 'Read Case Study',
      liveDemo: 'Live Demo',
      sourceCode: 'GitHub',
      backToProjects: 'Back to Projects',
      loading: 'Loading...',
      retry: 'Try again',
      errorTitle: 'Unable to load data',
      errorFallback: 'A network or server issue occurred. Please retry.',
      emptyState: 'No records available yet.',
      clearFilters: 'Clear filters',
      placeholderNotice: 'Draft / Placeholder content — pending final verification in Admin.',
      notAvailable: 'N/A',
      updatedAt: 'Updated',
      views: 'Views',
      downloads: 'Downloads',
      save: 'Save changes',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create',
      search: 'Search',
      all: 'All',
      status: 'Status',
      actions: 'Actions',
      confirmDelete: 'Confirm permanent deletion?',
    },
    home: {
      portraitCaption: 'Trần Ngọc Minh — Portrait placeholder (update via Admin)',
      scrollIndicator: 'Scroll to explore',
      bentoEyebrow: 'Overview',
      bentoHeading: 'End-to-end web development, done right.',
      locationLabel: 'Based in',
      focusLabel: 'Main Focus',
      publishedProjectsLabel: 'Projects',
      techStackLabel: 'Tech stack',
      skillUnit: 'skill',
      skillsUnit: 'skills',
      languagesLabel: 'Languages',
      languagesValue: 'English & Vietnamese',
      stackEyebrow: 'Technical Stack',
      stackHeading: 'Tech Stack & Architecture',
      stackSubheading:
        'The core tools I rely on to build and run web apps smoothly. Stable, type-safe, and maintainable technologies for production-grade delivery.',
      featuredEyebrow: 'Projects & Case Studies',
      featuredHeading: 'Projects Showcase',
      featuredSubheading:
        'A closer look at the problem, how I built it, what I handled, and the decisions I made.',
      experienceEyebrow: 'Career Trajectory',
      experienceHeading: 'Experience Timeline',
      servicesEyebrow: 'Capabilities',
      servicesHeading: 'Services Overview',
      servicesSubheading:
        'End-to-end delivery covering UI design, full-stack development, VPS/Docker deployment, and ongoing maintenance.',
      githubEyebrow: 'Open Source & Code Activity',
      githubHeading: 'GitHub Activity',
      githubFallbackTitle: 'GitHub activity is currently unavailable.',
      githubRepos: 'Public Repositories',
      githubFollowers: 'Followers',
      githubRecentCommits: 'Recent Commits',
      githubOpenProfile: 'Visit GitHub Profile',
      ctaEyebrow: 'Contact',
      ctaHeading: 'Need a dev? Reach out.',
      ctaBody:
        'Drop your project brief or role details below, quick and direct. No account or login required.',
      ctaPrimary: 'Send a Message',
      ctaSecondary: 'View CV',
    },
    about: {
      eyebrow: 'About',
      heading: 'Minimal code. Maximum reliability.',
      bioTitle: 'Background',
      skillsTitle: 'Technical stack',
      educationTitle: 'Education',
      certificationsTitle: 'Certifications',
      verifyCredential: 'Verify credential',
      workingPrinciplesTitle: 'HOW I WORK',
      principles: [
        {
          title: 'Simple enough to maintain',
          body: 'Clean data flows, clear APIs, and sensible components from the start. The less unnecessary complexity there is, the easier it is to fix later.',
        },
        {
          title: 'Speed backed by data',
          body: 'I measure first, then tweak. Image sizes, UI transitions, and database queries are optimized for how the app actually feels to use.',
        },
        {
          title: 'Solid foundations first',
          body: 'Auth, access control, automated backups, and reliable deployment are part of the core build—never an afterthought.',
        },
      ],
    },
    projects: {
      eyebrow: 'Archive',
      heading: 'Projects & Case Studies',
      subheading:
        'Filter by category, technology, or keyword. Only published projects appear on the public site.',
      searchPlaceholder: 'Search projects, technologies, problems...',
      filterCategory: 'Category',
      filterTech: 'Technology',
      layoutGrid: 'Grid view',
      layoutList: 'List view',
      featuredBadge: 'Featured',
      countLabel: 'projects',
      noResultsTitle: 'No matching projects found',
      noResultsBody: 'Adjust your search query or reset active filters to view all published work.',
      caseStudy: {
        overview: '01 / Overview',
        businessProblem: '02 / Business Problem',
        objectives: '03 / Objectives',
        myRole: '04 / My Role',
        coreFeatures: '05 / Core Features',
        technicalStack: '06 / Technical Stack',
        systemArchitecture: '07 / System Architecture',
        challenges: '08 / Development Challenges',
        solutions: '09 / Engineering Solutions',
        screenshots: '10 / Interface & Media',
        results: '11 / Outcomes & Results',
        relatedProjects: 'Related Projects',
        year: 'Year',
        category: 'Category',
        role: 'Role',
        links: 'Links',
        noPublicLinks: 'Repository and live demo links will appear once publicly approved.',
      },
    },
    experience: {
      eyebrow: 'Experience',
      heading: 'Roles, Responsibilities & Continuous Growth',
      subheading:
        'A chronological record of engineering roles, academic foundations, and verified credentials.',
      responsibilities: 'Key Responsibilities',
      outcomes: 'Documented Outcomes',
      educationEyebrow: 'Education',
      certificationsEyebrow: 'Certifications',
    },
    services: {
      eyebrow: 'Services',
      heading: 'Structured Web Delivery for Teams & Businesses',
      subheading:
        'Four focused service lines covering design, full-stack implementation, production deployment, and long-term maintenance.',
      deliverables: 'Typical Deliverables',
      process: 'Approach',
      requestService: 'Request this service',
      pricingNote:
        'Scope and estimates are tailored per project brief. Any budget entered in the contact form is an estimate, not a binding quote.',
      workflowTitle: 'Engagement Workflow',
      workflowSteps: [
        {
          step: '01',
          title: 'Discovery & Brief',
          body: 'Review business goals, user flows, technical constraints, and target timeline.',
        },
        {
          step: '02',
          title: 'Architecture & Proposal',
          body: 'Define system structure, deliverables, milestones, and transparent scope.',
        },
        {
          step: '03',
          title: 'Iterative Build',
          body: 'Develop frontend, backend, database, and responsive UI with regular checkpoints.',
        },
        {
          step: '04',
          title: 'Deploy & Handover',
          body: 'Configure VPS, Docker, Nginx, HTTPS, backups, and clear operational documentation.',
        },
      ],
    },
    contact: {
      eyebrow: 'Contact & Project Brief',
      heading: 'Start a project or discuss an opportunity.',
      subheading:
        'Submit a structured project brief or a direct inquiry. No registration or login is required.',
      directChannels: 'Direct Channels',
      responseNote:
        'Inquiries are recorded directly in the portfolio CRM with instant notification. Typical response within 24 hours.',
      formTitle: 'Send Inquiry',
      tabs: {
        projectBrief: 'Project Brief',
        general: 'General Contact',
      },
      fields: {
        fullName: 'Full Name',
        fullNamePlaceholder: 'Your full name',
        email: 'Email Address',
        emailPlaceholder: 'you@company.com',
        phone: 'Phone / Zalo (Optional)',
        phonePlaceholder: '+84 ...',
        service: 'Service Type',
        servicePlaceholder: 'Select a service',
        brief: 'Project Description / Message',
        briefPlaceholder:
          'Describe your goals, key features, current challenges, or role details...',
        budget: 'Estimated Budget (Optional)',
        budgetPlaceholder: 'e.g. $1,500 – $3,000 or 20 – 40M VND',
        budgetNote: 'Entered budget is an initial estimate only, not a formal quotation.',
        timeline: 'Desired Timeline (Optional)',
        timelinePlaceholder: 'e.g. 4–6 weeks, or target launch date',
        attachments: 'Attachments (Optional)',
        attachmentsHint: 'PDF, PNG, or JPEG up to 10 MB per file (max 3 files). Stored privately for review only.',
        privacyConsent:
          'I understand that my submitted contact information and attachments are used solely to review and respond to this inquiry, and will not be shared publicly.',
      },
      submit: 'Submit Inquiry',
      submitting: 'Submitting...',
      uploading: 'Uploading attachments...',
      successTitle: 'Inquiry Received',
      successBody:
        'Thank you for reaching out. Your request has been logged and I will review it shortly.',
      sendAnother: 'Send another inquiry',
    },
    resume: {
      eyebrow: 'Curriculum Vitae',
      heading: 'Online CV — Trần Ngọc Minh',
      subheading:
        'Switch between English and Vietnamese versions, inspect structured credentials, or download the published PDF.',
      selectLanguage: 'CV Language',
      downloadPdf: 'Download PDF',
      printCv: 'Print View',
      versionLabel: 'Version',
      publishedLabel: 'Published',
      noPdfTitle: 'PDF version not published yet',
      noPdfBody:
        'An official PDF for this language has not been uploaded in Admin yet. You can still review the structured online CV below or use Print View.',
      previewTitle: 'Structured CV Overview',
    },
    footer: {
      navigation: 'LINKS',
      connect: 'CONTACT',
      legal: 'Privacy & Governance',
      privacySummary:
        'Private by default. No third-party trackers.',
      rights: '',
      backToTop: 'Back to top',
    },
    crmStatus: {
      new: 'New',
      consulting: 'Consulting',
      quoted: 'Quoted',
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
    admin: {
      brandTitle: 'Portfolio Console',
      brandSubtitle: 'Portfolio & CRM Admin',
      signOut: 'Sign Out',
      backToSite: 'Public Site',
      roleAdmin: 'Administrator',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
      navGroups: {
        overview: 'Overview',
        crm: 'CRM & Leads',
        portfolio: 'Portfolio',
        profile: 'Profile & CV',
        system: 'System',
      },
      nav: {
        dashboard: 'Dashboard',
        profile: 'Profile',
        projects: 'Projects',
        skills: 'Skills',
        experience: 'Experience',
        education: 'Education',
        certifications: 'Certifications',
        services: 'Services',
        resume: 'Resume / CV',
        customers: 'Customers',
        inquiries: 'CRM Inquiries',
        media: 'Media Library',
        seo: 'SEO Metadata',
        settings: 'Settings',
      },
      login: {
        eyebrow: 'Restricted Area',
        title: 'Admin Sign In',
        subtitle: 'Authenticate to manage portfolio content, CRM leads, CV versions, and analytics.',
        email: 'Admin Email',
        password: 'Password',
        submit: 'Sign In',
        signingIn: 'Authenticating...',
        devHint:
          'Development Mock Mode active: enter any valid email and password (min 6 chars) to preview the Admin Console.',
      },
    },
  },
  vi: {
    nav: {
      home: 'Trang chủ',
      about: 'Giới thiệu',
      projects: 'Dự án',
      experience: 'Kinh nghiệm',
      services: 'Dịch vụ',
      contact: 'Liên hệ',
      downloadCv: 'Tải CV',
      admin: 'Quản trị',
      menu: 'Danh mục',
      close: 'Đóng',
      skipToContent: 'Chuyển tới nội dung chính',
    },
    theme: {
      light: 'Sáng',
      dark: 'Tối',
      toggle: 'Chuyển giao diện sáng/tối',
    },
    locale: {
      switchLabel: 'Chuyển ngôn ngữ',
    },
    availability: {
      open_to_work: 'Sẵn sàng nhận việc',
      available_for_freelance: 'Nhận dự án Freelance',
      busy: 'Đang bận dự án',
      unavailable: 'Tạm ngưng nhận việc',
    },
    common: {
      viewProjects: 'Xem dự án',
      contactMe: 'Liên hệ',
      viewAll: 'Xem tất cả',
      viewCaseStudy: 'Xem Case Study',
      liveDemo: 'Xem bản chạy thử',
      sourceCode: 'GitHub',
      backToProjects: 'Quay lại Dự án',
      loading: 'Đang tải...',
      retry: 'Thử lại',
      errorTitle: 'Không thể tải dữ liệu',
      errorFallback: 'Đã xảy ra lỗi kết nối hoặc máy chủ. Vui lòng thử lại.',
      emptyState: 'Chưa có dữ liệu hiển thị.',
      clearFilters: 'Xóa bộ lọc',
      placeholderNotice: 'Nội dung mẫu / chờ xác nhận — cập nhật dữ liệu thật trong trang Quản trị.',
      notAvailable: 'N/A',
      updatedAt: 'Cập nhật',
      views: 'Lượt xem',
      downloads: 'Lượt tải',
      save: 'Lưu thay đổi',
      cancel: 'Hủy',
      delete: 'Xóa',
      edit: 'Chỉnh sửa',
      create: 'Thêm mới',
      search: 'Tìm kiếm',
      all: 'Tất cả',
      status: 'Trạng thái',
      actions: 'Thao tác',
      confirmDelete: 'Xác nhận xóa vĩnh viễn mục này?',
    },
    home: {
      portraitCaption: 'Trần Ngọc Minh — Ảnh chân dung mẫu (cập nhật tại Admin)',
      scrollIndicator: 'Cuộn để khám phá',
      bentoEyebrow: 'Tổng quan',
      bentoHeading: 'Từ giao diện gọn gàng đến triển khai ổn định.',
      locationLabel: 'Địa điểm',
      focusLabel: 'Công việc chính',
      publishedProjectsLabel: 'Dự án',
      techStackLabel: 'Công nghệ sử dụng',
      skillUnit: 'kỹ năng',
      skillsUnit: 'kỹ năng',
      languagesLabel: 'Ngôn ngữ',
      languagesValue: 'Tiếng Anh & Tiếng Việt',
      stackEyebrow: 'Công nghệ',
      stackHeading: 'Nền tảng & Kiến trúc',
      stackSubheading:
        'Tập trung vào các công nghệ ổn định, chặt chẽ về kiểu dữ liệu và dễ bảo trì lâu dài trên môi trường production.',
      featuredEyebrow: 'Dự án & Case Study',
      featuredHeading: 'Dự án nổi bật',
      featuredSubheading:
        'Để có cái nhìn tổng quan, cách tôi dựng hệ thống, xử lí vấn đề và giải pháp. Các quyết định kỹ thuật được minh chứng trong từng dự án.',
      experienceEyebrow: 'Hành trình nghề nghiệp',
      experienceHeading: 'Kinh nghiệm làm việc',
      servicesEyebrow: 'Năng lực triển khai',
      servicesHeading: 'Tổng quan dịch vụ',
      servicesSubheading:
        'Đồng hành trọn vòng đời sản phẩm: thiết kế giao diện, lập trình Full-stack, triển khai VPS/Docker và bảo trì.',
      githubEyebrow: 'Hoạt động mã nguồn',
      githubHeading: 'Hoạt động GitHub',
      githubFallbackTitle: 'Hoạt động GitHub tạm thời chưa hiển thị.',
      githubRepos: 'Repository công khai',
      githubFollowers: 'Người theo dõi',
      githubRecentCommits: 'Commit gần đây',
      githubOpenProfile: 'Mở trang GitHub',
      ctaEyebrow: 'Liên hệ',
      ctaHeading: 'Cần người làm web? Nhắn tôi.',
      ctaBody:
        'Gửi nhanh yêu cầu dự án hoặc vị trí tuyển dụng bên dưới. Không cần đăng ký hay đăng nhập.',
      ctaPrimary: 'Gửi tin nhắn',
      ctaSecondary: 'Xem CV',
    },
    about: {
      eyebrow: 'Giới thiệu',
      heading: 'Tối giản code. Tối đa ổn định.',
      bioTitle: 'Hồ sơ cá nhân',
      skillsTitle: 'Công nghệ sử dụng',
      educationTitle: 'Học vấn',
      certificationsTitle: 'Chứng chỉ',
      verifyCredential: 'Xác thực chứng chỉ',
      workingPrinciplesTitle: 'Nguyên tắc làm việc',
      principles: [
        {
          title: 'Đơn giản để dễ sửa',
          body: 'Làm rõ luồng dữ liệu, API và cách chia component ngay từ đầu. Càng ít phức tạp thừa, về sau càng đỡ cực khi bảo trì.',
        },
        {
          title: 'Nhanh nhưng phải có căn cứ',
          body: 'Đo trước rồi mới tối ưu. Từ dung lượng ảnh, chuyển động giao diện đến truy vấn dữ liệu đều dựa trên trải nghiệm thực tế của người dùng.',
        },
        {
          title: 'Làm chắc ngay từ nền',
          body: 'Xác thực, phân quyền, backup dữ liệu và deploy chuẩn là phần bắt buộc khi tôi làm web, chứ không phải thứ để lại làm sau.',
        },
      ],
    },
    projects: {
      eyebrow: 'Danh mục dự án',
      heading: 'Dự án & Case Study',
      subheading:
        'Tìm kiếm và lọc theo danh mục hoặc công nghệ. Chỉ các dự án ở trạng thái Công bố mới hiển thị công khai.',
      searchPlaceholder: 'Tìm theo tên dự án, công nghệ, bài toán...',
      filterCategory: 'Danh mục',
      filterTech: 'Công nghệ',
      layoutGrid: 'Dạng lưới',
      layoutList: 'Dạng danh sách',
      featuredBadge: 'Nổi bật',
      countLabel: 'dự án',
      noResultsTitle: 'Không tìm thấy dự án phù hợp',
      noResultsBody: 'Hãy thay đổi từ khóa hoặc xóa bộ lọc đang chọn để xem toàn bộ dự án công khai.',
      caseStudy: {
        overview: '01 / Tổng quan',
        businessProblem: '02 / Bài toán nghiệp vụ',
        objectives: '03 / Mục tiêu',
        myRole: '04 / Vai trò của tôi',
        coreFeatures: '05 / Tính năng cốt lõi',
        technicalStack: '06 / Công nghệ sử dụng',
        systemArchitecture: '07 / Kiến trúc hệ thống',
        challenges: '08 / Thách thức kỹ thuật',
        solutions: '09 / Giải pháp triển khai',
        screenshots: '10 / Giao diện & Minh chứng',
        results: '11 / Kết quả đạt được',
        relatedProjects: 'Dự án liên quan',
        year: 'Năm',
        category: 'Danh mục',
        role: 'Vai trò',
        links: 'Liên kết',
        noPublicLinks: 'Liên kết mã nguồn và bản demo sẽ hiển thị khi được phê duyệt công khai.',
      },
    },
    experience: {
      eyebrow: 'Kinh nghiệm',
      heading: 'Vai trò, Trách nhiệm & Quá trình phát triển',
      subheading:
        'Hồ sơ theo dòng thời gian về kinh nghiệm thực tế, nền tảng học vấn và chứng chỉ chuyên môn.',
      responsibilities: 'Trách nhiệm chính',
      outcomes: 'Kết quả & Đóng góp',
      educationEyebrow: 'Học vấn',
      certificationsEyebrow: 'Chứng chỉ',
    },
    services: {
      eyebrow: 'Dịch vụ',
      heading: 'Giải pháp Website trọn gói cho Cá nhân & Doanh nghiệp',
      subheading:
        'Bốn nhóm dịch vụ trọng tâm từ thiết kế giao diện, lập trình Full-stack, triển khai hệ thống đến bảo trì dài hạn.',
      deliverables: 'Hạng mục bàn giao',
      process: 'Cách tiếp cận',
      requestService: 'Gửi yêu cầu dịch vụ này',
      pricingNote:
        'Phạm vi và chi phí được xác định theo từng yêu cầu cụ thể. Ngân sách khách hàng nhập chỉ mang tính dự kiến, không phải báo giá chính thức.',
      workflowTitle: 'Quy trình làm việc',
      workflowSteps: [
        {
          step: '01',
          title: 'Tiếp nhận & Phân tích',
          body: 'Làm rõ mục tiêu nghiệp vụ, luồng người dùng, yêu cầu kỹ thuật và tiến độ mong muốn.',
        },
        {
          step: '02',
          title: 'Kiến trúc & Đề xuất',
          body: 'Xác định cấu trúc hệ thống, phạm vi bàn giao, các mốc tiến độ và phương án triển khai.',
        },
        {
          step: '03',
          title: 'Phát triển theo giai đoạn',
          body: 'Xây dựng Frontend, Backend, cơ sở dữ liệu và kiểm thử định kỳ theo từng mốc.',
        },
        {
          step: '04',
          title: 'Triển khai & Bàn giao',
          body: 'Cấu hình VPS, Docker, Nginx, HTTPS, sao lưu dữ liệu và tài liệu vận hành rõ ràng.',
        },
      ],
    },
    contact: {
      eyebrow: 'Liên hệ & Yêu cầu dự án',
      heading: 'Bắt đầu dự án hoặc trao đổi cơ hội hợp tác.',
      subheading:
        'Gửi brief dự án chi tiết hoặc tin nhắn liên hệ trực tiếp. Không yêu cầu đăng ký hay đăng nhập.',
      directChannels: 'Kênh liên hệ trực tiếp',
      responseNote:
        'Mọi yêu cầu được lưu trực tiếp vào hệ thống CRM kèm thông báo tức thì. Phản hồi dự kiến trong vòng 24 giờ.',
      formTitle: 'Gửi thông tin',
      tabs: {
        projectBrief: 'Yêu cầu dự án',
        general: 'Liên hệ chung',
      },
      fields: {
        fullName: 'Họ và tên',
        fullNamePlaceholder: 'Nhập họ và tên của bạn',
        email: 'Địa chỉ Email',
        emailPlaceholder: 'ban@congty.com',
        phone: 'Số điện thoại / Zalo (Không bắt buộc)',
        phonePlaceholder: '09xx xxx xxx',
        service: 'Loại dịch vụ',
        servicePlaceholder: 'Chọn dịch vụ quan tâm',
        brief: 'Mô tả yêu cầu / Nội dung liên hệ',
        briefPlaceholder:
          'Mô tả mục tiêu dự án, tính năng mong muốn, hiện trạng hoặc thông tin tuyển dụng...',
        budget: 'Ngân sách dự kiến (Không bắt buộc)',
        budgetPlaceholder: 'Ví dụ: 15 – 30 triệu VND',
        budgetNote: 'Ngân sách nhập vào chỉ là mức dự kiến ban đầu, không phải cam kết hay báo giá.',
        timeline: 'Thời gian mong muốn (Không bắt buộc)',
        timelinePlaceholder: 'Ví dụ: 4–6 tuần hoặc ngày dự kiến ra mắt',
        attachments: 'Tài liệu đính kèm (Không bắt buộc)',
        attachmentsHint: 'Hỗ trợ PDF, PNG, JPEG tối đa 10 MB/tệp (tối đa 3 tệp). Lưu trữ riêng tư chỉ phục vụ tư vấn.',
        privacyConsent:
          'Tôi hiểu rằng thông tin liên hệ và tệp đính kèm chỉ được sử dụng để tư vấn, phản hồi yêu cầu này và không công khai cho bên thứ ba.',
      },
      submit: 'Gửi yêu cầu',
      submitting: 'Đang gửi...',
      uploading: 'Đang tải tệp đính kèm...',
      successTitle: 'Đã tiếp nhận yêu cầu',
      successBody:
        'Cảm ơn bạn đã liên hệ. Yêu cầu của bạn đã được ghi nhận vào hệ thống và tôi sẽ phản hồi sớm nhất.',
      sendAnother: 'Gửi yêu cầu khác',
    },
    resume: {
      eyebrow: 'Hồ sơ năng lực',
      heading: 'CV Trực tuyến — Trần Ngọc Minh',
      subheading:
        'Chuyển đổi phiên bản tiếng Anh / tiếng Việt, xem thông tin cấu trúc hoặc tải bản PDF chính thức.',
      selectLanguage: 'Ngôn ngữ CV',
      downloadPdf: 'Tải xuống PDF',
      printCv: 'Chế độ in',
      versionLabel: 'Phiên bản',
      publishedLabel: 'Công bố',
      noPdfTitle: 'Chưa công bố tệp PDF cho ngôn ngữ này',
      noPdfBody:
        'Bản PDF chính thức cho ngôn ngữ đang chọn chưa được tải lên từ trang Quản trị. Bạn vẫn có thể xem bản CV trực tuyến bên dưới hoặc in trực tiếp.',
      previewTitle: 'Bản CV cấu trúc trực tuyến',
    },
    footer: {
      navigation: 'Điều hướng',
      connect: 'Kết nối',
      legal: 'Quyền riêng tư',
      privacySummary:
        'Mặc định bảo mật. Không mã theo dõi bên thứ ba.',
      rights: '',
      backToTop: 'Lên đầu trang',
    },
    crmStatus: {
      new: 'Mới',
      consulting: 'Đang tư vấn',
      quoted: 'Báo giá',
      in_progress: 'Đang thực hiện',
      completed: 'Hoàn thành',
      cancelled: 'Hủy',
    },
    admin: {
      brandTitle: 'Portfolio Console',
      brandSubtitle: 'Quản trị Portfolio & CRM',
      signOut: 'Đăng xuất',
      backToSite: 'Trang công khai',
      roleAdmin: 'Quản trị viên',
      collapseSidebar: 'Thu gọn thanh bên',
      expandSidebar: 'Mở rộng thanh bên',
      navGroups: {
        overview: 'Tổng quan',
        crm: 'CRM & Khách hàng',
        portfolio: 'Nội dung Portfolio',
        profile: 'Hồ sơ & CV',
        system: 'Hệ thống',
      },
      nav: {
        dashboard: 'Tổng quan',
        profile: 'Hồ sơ cá nhân',
        projects: 'Dự án',
        skills: 'Kỹ năng',
        experience: 'Kinh nghiệm',
        education: 'Học vấn',
        certifications: 'Chứng chỉ',
        services: 'Dịch vụ',
        resume: 'Quản lý CV',
        customers: 'Khách hàng',
        inquiries: 'CRM Yêu cầu',
        media: 'Thư viện Media',
        seo: 'Cấu hình SEO',
        settings: 'Cài đặt hệ thống',
      },
      login: {
        eyebrow: 'Khu vực quản trị',
        title: 'Đăng nhập Admin',
        subtitle: 'Xác thực để quản lý nội dung portfolio, khách hàng CRM, phiên bản CV và thống kê.',
        email: 'Email quản trị',
        password: 'Mật khẩu',
        submit: 'Đăng nhập',
        signingIn: 'Đang xác thực...',
        devHint:
          'Chế độ Mock phát triển đang bật: nhập email và mật khẩu bất kỳ (tối thiểu 6 ký tự) để trải nghiệm giao diện Admin.',
      },
    },
  },
};
