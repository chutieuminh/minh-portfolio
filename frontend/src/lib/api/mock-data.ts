import type { AdminStoreBundle } from '@/types/api';

/**
 * Development-only seed data strictly aligned with BA_Portfolio_Tran_Ngoc_Minh.docx.
 * - No fabricated achievements, fake years of experience, or synthetic GitHub counts.
 * - Items awaiting real personal input are explicitly marked `isPlaceholder: true`.
 */
export const INITIAL_DEV_STORE: AdminStoreBundle = {
  profile: {
    id: 'profile-owner',
    fullName: 'Trần Ngọc Minh',
    initials: 'TNM',
    title: {
      en: 'Full-stack Web Developer',
      vi: 'Full-stack Web Developer',
    },
    headline: {
      en: 'Designing and engineering structured web systems from interface to deployment.',
      vi: 'Thiết kế và xây dựng hệ thống web mạch lạc từ giao diện đến triển khai thực tế.',
    },
    shortBio: {
      en: 'Full-stack Web Developer focused on clean frontend architecture, type-safe REST APIs, relational databases, and production-ready web delivery.',
      vi: 'Lập trình viên Full-stack tập trung vào kiến trúc frontend rõ ràng, REST API chặt chẽ, cơ sở dữ liệu quan hệ và triển khai sản phẩm web thực tế.',
    },
    longBio: {
      en: 'I build web applications that bridge refined user interfaces with dependable backend engineering. My work spans requirements analysis, responsive UI systems, Express.js / Node.js APIs, MySQL data modeling, and Linux / Docker deployment. [Placeholder: replace with confirmed personal bio in Admin -> Profile.]',
      vi: 'Tôi xây dựng các ứng dụng web kết nối trải nghiệm giao diện tinh gọn với hệ thống backend ổn định. Công việc bao gồm phân tích nghiệp vụ, giao diện responsive, REST API với Node.js / Express.js, thiết kế cơ sở dữ liệu MySQL và triển khai trên Linux / Docker. [Nội dung mẫu: cập nhật tiểu sử chính thức tại Admin -> Hồ sơ cá nhân.]',
    },
    location: {
      en: 'Vietnam (Update city in Admin)',
      vi: 'Việt Nam (Cập nhật thành phố tại Admin)',
    },
    availability: 'open_to_work',
    availabilityNote: {
      en: 'Open to Full-stack Developer roles and select web engineering projects.',
      vi: 'Sẵn sàng cho vị trí Full-stack Web Developer và các dự án web phù hợp.',
    },
    focusAreas: {
      en: 'Next.js · TypeScript · Express.js · MySQL · Deployment',
      vi: 'Next.js · TypeScript · Express.js · MySQL · Triển khai hệ thống',
    },
    avatarUrl: null,
    email: 'contact@tranngocminh.com',
    phone: '',
    githubUrl: '',
    githubUsername: '',
    linkedinUrl: '',
    websiteDomain: 'tranngocminh.com',
    isPlaceholder: true,
  },
  skillGroups: [
    {
      id: 'sg-frontend',
      name: { en: 'Frontend & UI Engineering', vi: 'Frontend & Giao diện' },
      description: {
        en: 'Component architecture, semantic accessibility, responsive systems, and purposeful motion.',
        vi: 'Kiến trúc component, chuẩn truy cập, giao diện responsive và chuyển động có chủ đích.',
      },
      sortOrder: 1,
      visible: true,
      skills: [
        { id: 'sk-1', groupId: 'sg-frontend', name: 'Next.js (App Router)', sortOrder: 1, visible: true },
        { id: 'sk-2', groupId: 'sg-frontend', name: 'React', sortOrder: 2, visible: true },
        { id: 'sk-3', groupId: 'sg-frontend', name: 'TypeScript', sortOrder: 3, visible: true },
        { id: 'sk-4', groupId: 'sg-frontend', name: 'Tailwind CSS', sortOrder: 4, visible: true },
        { id: 'sk-5', groupId: 'sg-frontend', name: 'GSAP', sortOrder: 5, visible: true },
        { id: 'sk-6', groupId: 'sg-frontend', name: 'HTML5 / CSS3', sortOrder: 6, visible: true },
      ],
    },
    {
      id: 'sg-backend',
      name: { en: 'Backend & APIs', vi: 'Backend & API' },
      description: {
        en: 'RESTful service design, validation, authentication, business rules, and third-party integrations.',
        vi: 'Thiết kế REST API, kiểm tra dữ liệu, xác thực, quy tắc nghiệp vụ và tích hợp hệ thống.',
      },
      sortOrder: 2,
      visible: true,
      skills: [
        { id: 'sk-7', groupId: 'sg-backend', name: 'Node.js', sortOrder: 1, visible: true },
        { id: 'sk-8', groupId: 'sg-backend', name: 'Express.js', sortOrder: 2, visible: true },
        { id: 'sk-9', groupId: 'sg-backend', name: 'REST API Design', sortOrder: 3, visible: true },
        { id: 'sk-10', groupId: 'sg-backend', name: 'Zod Validation', sortOrder: 4, visible: true },
        { id: 'sk-11', groupId: 'sg-backend', name: 'Session & JWT Auth', sortOrder: 5, visible: true },
      ],
    },
    {
      id: 'sg-database',
      name: { en: 'Database & Storage', vi: 'Cơ sở dữ liệu & Lưu trữ' },
      description: {
        en: 'Relational schema design, indexing, transactional integrity, and structured file storage.',
        vi: 'Thiết kế lược đồ quan hệ, tối ưu chỉ mục, transaction và phân tách lưu trữ tệp.',
      },
      sortOrder: 3,
      visible: true,
      skills: [
        { id: 'sk-12', groupId: 'sg-database', name: 'MySQL', sortOrder: 1, visible: true },
        { id: 'sk-13', groupId: 'sg-database', name: 'SQL & Indexing', sortOrder: 2, visible: true },
        { id: 'sk-14', groupId: 'sg-database', name: 'Database Migrations', sortOrder: 3, visible: true },
      ],
    },
    {
      id: 'sg-devops',
      name: { en: 'Deployment & Operations', vi: 'Triển khai & Vận hành' },
      description: {
        en: 'Containerized deployments, reverse proxy configuration, TLS, backups, and CI/CD pipelines.',
        vi: 'Triển khai container, cấu hình reverse proxy, chứng chỉ HTTPS, sao lưu và CI/CD.',
      },
      sortOrder: 4,
      visible: true,
      skills: [
        { id: 'sk-15', groupId: 'sg-devops', name: 'Docker & Docker Compose', sortOrder: 1, visible: true },
        { id: 'sk-16', groupId: 'sg-devops', name: 'Nginx & HTTPS', sortOrder: 2, visible: true },
        { id: 'sk-17', groupId: 'sg-devops', name: 'Linux VPS', sortOrder: 3, visible: true },
        { id: 'sk-18', groupId: 'sg-devops', name: 'Git & GitHub Actions', sortOrder: 4, visible: true },
      ],
    },
  ],
  projects: [
    {
      id: 'proj-hai-premium',
      slug: 'hai-premium-shop',
      title: { en: 'Hải Premium Shop', vi: 'Hải Premium Shop' },
      summary: {
        en: 'Digital service storefront with structured catalog, package selection, and order administration.',
        vi: 'Nền tảng giới thiệu và quản lý các gói dịch vụ số kèm luồng quản trị đơn hàng.',
      },
      category: 'Full-stack',
      status: 'published',
      featured: true,
      year: 'TBD',
      role: {
        en: 'Full-stack Developer (Confirm exact scope in Admin)',
        vi: 'Lập trình viên Full-stack (Xác nhận phạm vi thực tế tại Admin)',
      },
      techStack: ['React', 'Node.js', 'Express.js', 'MySQL', 'REST API'],
      thumbnailUrl: null,
      demoUrl: null,
      githubUrl: null,
      viewsCount: 0,
      sortOrder: 1,
      isPlaceholder: true,
      updatedAt: '2026-12-19T10:00:00.000Z',
      caseStudy: {
        overview: {
          en: 'Candidate case study referenced in the business analysis document. Designed to present digital service packages clearly while supporting back-office catalog and order workflows.',
          vi: 'Case Study ứng viên theo tài liệu phân tích nghiệp vụ. Xây dựng nhằm trình bày rõ ràng các gói dịch vụ số và hỗ trợ quản trị danh mục, đơn hàng.',
        },
        businessProblem: {
          en: 'Manual service inquiries and fragmented spreadsheets slowed down package lookup, order tracking, and customer status updates.',
          vi: 'Việc tiếp nhận đơn thủ công và quản lý rời rạc gây khó khăn cho tra cứu gói dịch vụ, theo dõi đơn hàng và cập nhật trạng thái cho khách.',
        },
        objectives: [
          {
            en: 'Provide a clear, fast catalog for browsing digital service tiers.',
            vi: 'Cung cấp danh mục gói dịch vụ rõ ràng, tốc độ tải nhanh.',
          },
          {
            en: 'Centralize order intake, package management, and admin notifications.',
            vi: 'Tập trung hóa tiếp nhận đơn hàng, quản lý gói và thông báo quản trị.',
          },
        ],
        myRole: {
          en: '[Placeholder] Confirm exact personal responsibilities across frontend UI, API design, database schema, and VPS deployment.',
          vi: '[Nội dung mẫu] Cần xác nhận cụ thể trách nhiệm cá nhân ở các phần giao diện, thiết kế API, cơ sở dữ liệu và triển khai VPS.',
        },
        coreFeatures: [
          {
            en: 'Structured digital product and service package catalog',
            vi: 'Danh mục sản phẩm và các gói dịch vụ số có cấu trúc',
          },
          {
            en: 'Order management workflow and status tracking',
            vi: 'Quy trình quản lý và theo dõi trạng thái đơn hàng',
          },
          {
            en: 'Admin authentication and operational notifications',
            vi: 'Xác thực quản trị và thông báo vận hành',
          },
        ],
        systemArchitecture: {
          en: 'Separated frontend client communicating with a Node.js / Express.js REST API backed by MySQL, served behind Nginx over HTTPS.',
          vi: 'Kiến trúc tách biệt Frontend và Backend Node.js / Express.js REST API kết nối MySQL, vận hành sau Nginx HTTPS.',
        },
        developmentChallenges: [
          {
            en: 'Keeping package pricing and availability consistent between storefront and admin updates.',
            vi: 'Đảm bảo đồng bộ dữ liệu gói dịch vụ và trạng thái hiển thị giữa trang công khai và quản trị.',
          },
        ],
        solutions: [
          {
            en: 'Normalized database tables with server-side validation and clean API contracts.',
            vi: 'Chuẩn hóa lược đồ cơ sở dữ liệu kết hợp kiểm tra dữ liệu phía máy chủ và API contract nhất quán.',
          },
        ],
        results: [
          {
            en: '[Placeholder] Add verified post-launch results or client feedback once approved for public disclosure.',
            vi: '[Nội dung mẫu] Bổ sung kết quả thực tế đã xác nhận khi được phép công bố.',
          },
        ],
      },
      media: [],
    },
    {
      id: 'proj-ty1-barbershop',
      slug: 'ty1-barbershop',
      title: { en: 'TY1 Barbershop', vi: 'TY1 Barbershop' },
      summary: {
        en: 'Appointment scheduling web application with service selection and conflict prevention rules.',
        vi: 'Ứng dụng đặt lịch cắt tóc trực tuyến với luồng chọn dịch vụ và kiểm tra trùng lịch.',
      },
      category: 'Web App',
      status: 'published',
      featured: true,
      year: 'TBD',
      role: {
        en: 'Web Developer (Confirm exact scope in Admin)',
        vi: 'Lập trình viên Web (Xác nhận phạm vi thực tế tại Admin)',
      },
      techStack: ['TypeScript', 'React', 'REST API', 'SQL'],
      thumbnailUrl: null,
      demoUrl: null,
      githubUrl: null,
      viewsCount: 0,
      sortOrder: 2,
      isPlaceholder: true,
      updatedAt: '2026-12-19T10:00:00.000Z',
      caseStudy: {
        overview: {
          en: 'Candidate case study for a barbershop booking and schedule management system designed to streamline customer appointments.',
          vi: 'Case Study ứng viên cho hệ thống đặt lịch và quản lý khung giờ phục vụ tại tiệm cắt tóc.',
        },
        businessProblem: {
          en: 'Phone and chat bookings frequently resulted in overlapping time slots and unclear service duration planning.',
          vi: 'Đặt lịch qua tin nhắn và điện thoại dễ phát sinh trùng khung giờ và khó kiểm soát thời lượng từng dịch vụ.',
        },
        objectives: [
          {
            en: 'Enable step-by-step online booking without requiring account registration.',
            vi: 'Cho phép khách đặt lịch trực tuyến theo từng bước mà không cần tạo tài khoản.',
          },
          {
            en: 'Validate slot availability against existing bookings in real time.',
            vi: 'Kiểm tra khung giờ trống theo quy tắc nghiệp vụ để hạn chế trùng lịch.',
          },
        ],
        myRole: {
          en: '[Placeholder] Confirm exact personal role, team structure (if any), and deployed modules.',
          vi: '[Nội dung mẫu] Xác nhận vai trò thực tế, cơ cấu nhóm (nếu có) và các phân hệ đã triển khai.',
        },
        coreFeatures: [
          { en: 'Service catalog with duration metadata', vi: 'Danh sách dịch vụ kèm thời lượng dự kiến' },
          { en: 'Time-slot selection and overlap validation', vi: 'Chọn khung giờ và kiểm tra xung đột lịch hẹn' },
          { en: 'Staff schedule and appointment status overview', vi: 'Quản lý danh sách và trạng thái lịch hẹn' },
        ],
        systemArchitecture: {
          en: 'Modular web frontend integrated with REST endpoints for slot availability calculation and persistent SQL storage.',
          vi: 'Giao diện web theo module kết nối REST API tính toán khung giờ trống và lưu trữ bằng cơ sở dữ liệu SQL.',
        },
        developmentChallenges: [
          {
            en: 'Preventing double-booking when two customers select the same time slot simultaneously.',
            vi: 'Hạn chế tình trạng đặt trùng khi hai khách chọn cùng khung giờ tại một thời điểm.',
          },
        ],
        solutions: [
          {
            en: 'Enforced server-side slot verification and transactional booking commits.',
            vi: 'Kiểm tra tính khả dụng phía server kết hợp transaction khi xác nhận lịch hẹn.',
          },
        ],
        results: [
          {
            en: '[Placeholder] Add verified outcomes once approved for publication.',
            vi: '[Nội dung mẫu] Bổ sung kết quả thực tế khi có số liệu xác nhận.',
          },
        ],
      },
      media: [],
    },
    {
      id: 'proj-borra-jsc',
      slug: 'borrajsc-service-crm',
      title: { en: 'BorraJSC Service & CRM Platform', vi: 'Nền tảng Dịch vụ & CRM BorraJSC' },
      summary: {
        en: 'Corporate service showcase integrated with structured consultation intake and lead tracking.',
        vi: 'Website giới thiệu dịch vụ doanh nghiệp kết hợp tiếp nhận tư vấn và quản lý khách hàng.',
      },
      category: 'Business',
      status: 'published',
      featured: true,
      year: 'TBD',
      role: {
        en: 'Business Analysis & Web Architecture (To be confirmed)',
        vi: 'Phân tích nghiệp vụ & Kiến trúc Web (Cần xác nhận)',
      },
      techStack: ['Next.js', 'TypeScript', 'Express.js', 'MySQL'],
      thumbnailUrl: null,
      demoUrl: null,
      githubUrl: null,
      viewsCount: 0,
      sortOrder: 3,
      isPlaceholder: true,
      updatedAt: '2026-12-19T10:00:00.000Z',
      caseStudy: {
        overview: {
          en: 'Candidate case study connecting public service discovery with an internal consultation workflow and customer management module.',
          vi: 'Case Study ứng viên kết nối trang giới thiệu dịch vụ công khai với quy trình tư vấn và quản lý khách hàng nội bộ.',
        },
        businessProblem: {
          en: 'Service inquiries lacked structured requirements, making follow-up and internal assignment inconsistent.',
          vi: 'Yêu cầu tư vấn thiếu thông tin cấu trúc khiến việc theo dõi tiến độ và phản hồi khách hàng thiếu đồng nhất.',
        },
        objectives: [
          {
            en: 'Present corporate services with clear deliverables and inquiry entry points.',
            vi: 'Trình bày danh mục dịch vụ rõ ràng kèm điểm chạm gửi yêu cầu trực tiếp.',
          },
          {
            en: 'Track lead progression from initial intake to completion.',
            vi: 'Theo dõi trạng thái khách hàng từ lúc tiếp nhận đến hoàn tất.',
          },
        ],
        myRole: {
          en: '[Placeholder] Confirm exact scope between business analysis, UI design, and full-stack development.',
          vi: '[Nội dung mẫu] Xác nhận phạm vi thực tế giữa phân tích nghiệp vụ, thiết kế giao diện và lập trình.',
        },
        coreFeatures: [
          { en: 'Structured service presentation pages', vi: 'Trang giới thiệu dịch vụ có cấu trúc rõ ràng' },
          { en: 'Guided consultation brief submission', vi: 'Biểu mẫu tiếp nhận nhu cầu tư vấn có kiểm tra dữ liệu' },
          { en: 'Internal lead tracking and status history', vi: 'Quản lý khách hàng và lịch sử trạng thái xử lý' },
        ],
        systemArchitecture: {
          en: 'Public web portal paired with an authenticated administrative workspace over a shared REST API.',
          vi: 'Cổng thông tin công khai kết nối cùng không gian quản trị có xác thực thông qua REST API thống nhất.',
        },
        developmentChallenges: [
          {
            en: 'Balancing comprehensive lead intake fields with a frictionless form experience.',
            vi: 'Cân bằng giữa việc thu thập đủ dữ liệu tư vấn và trải nghiệm điền biểu mẫu gọn nhẹ.',
          },
        ],
        solutions: [
          {
            en: 'Separated required contact fields from optional project scoping details.',
            vi: 'Tách biệt nhóm trường bắt buộc và nhóm thông tin mở rộng không bắt buộc.',
          },
        ],
        results: [
          {
            en: '[Placeholder] Confirm approved outcomes prior to public launch.',
            vi: '[Nội dung mẫu] Bổ sung kết quả đã xác nhận trước khi công khai chính thức.',
          },
        ],
      },
      media: [],
    },
    {
      id: 'proj-portfolio-crm',
      slug: 'tranngocminh-portfolio-platform',
      title: {
        en: 'Personal Portfolio & Lightweight CRM',
        vi: 'Hệ thống Portfolio cá nhân & CRM thu gọn',
      },
      summary: {
        en: 'Bilingual Next.js + Express.js + MySQL portfolio platform with GSAP motion, CV versioning, and lead management.',
        vi: 'Nền tảng portfolio song ngữ Next.js + Express.js + MySQL tích hợp GSAP, quản lý phiên bản CV và CRM.',
      },
      category: 'Full-stack',
      status: 'published',
      featured: false,
      year: '2026',
      role: {
        en: 'Owner & Full-stack Web Developer',
        vi: 'Chủ dự án & Full-stack Web Developer',
      },
      techStack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'GSAP', 'Express.js', 'MySQL', 'Docker'],
      thumbnailUrl: null,
      demoUrl: 'https://tranngocminh.com',
      githubUrl: null,
      viewsCount: 0,
      sortOrder: 4,
      isPlaceholder: false,
      updatedAt: '2026-12-19T10:00:00.000Z',
      caseStudy: {
        overview: {
          en: 'A production-oriented personal portfolio engineered as a real full-stack product rather than a static resume template.',
          vi: 'Sản phẩm portfolio cá nhân định hướng thương mại, được thiết kế như một hệ thống full-stack hoàn chỉnh thay vì trang CV tĩnh.',
        },
        businessProblem: {
          en: 'Static portfolio templates make content updates slow, lack bilingual governance, and provide no structured way to handle client briefs or analytics.',
          vi: 'Các mẫu portfolio tĩnh khó cập nhật nội dung song ngữ, không có quy trình tiếp nhận brief khách hàng và thiếu đo lường thực tế.',
        },
        objectives: [
          {
            en: 'Deliver a monochrome editorial frontend with purposeful GSAP interactions and strong Core Web Vitals.',
            vi: 'Xây dựng giao diện tối giản đơn sắc với chuyển động GSAP có chủ đích và hiệu năng cao.',
          },
          {
            en: 'Provide an admin console for content CRUD, atomic CV publishing, CRM lead tracking, and first-party analytics.',
            vi: 'Cung cấp hệ thống quản trị nội dung, công bố CV song ngữ, theo dõi CRM và đo lường dữ liệu thực.',
          },
        ],
        myRole: {
          en: 'End-to-end product specification, UI/UX design system, Next.js frontend engineering, API contract design, and deployment architecture.',
          vi: 'Phân tích nghiệp vụ, thiết kế Design System, lập trình Frontend Next.js, thiết kế API contract và kiến trúc triển khai.',
        },
        coreFeatures: [
          { en: 'Bilingual English / Vietnamese public showcase with Light / Dark theme', vi: 'Giao diện công khai song ngữ Anh / Việt cùng chế độ Sáng / Tối' },
          { en: 'Structured Case Studies with filtering, search, and GSAP Flip layout transitions', vi: 'Trang Case Study chi tiết với tìm kiếm, lọc công nghệ và chuyển đổi bố cục GSAP Flip' },
          { en: 'Project brief intake with private file attachments and 6-stage CRM workflow', vi: 'Biểu mẫu nhận brief dự án có tệp đính kèm riêng tư và quy trình CRM 6 trạng thái' },
        ],
        systemArchitecture: {
          en: 'Browser -> Nginx HTTPS -> Next.js App Router Frontend -> Express.js TypeScript REST API -> MySQL, orchestrated via Docker Compose with separated public/private storage.',
          vi: 'Trình duyệt -> Nginx HTTPS -> Next.js App Router -> Express.js TypeScript REST API -> MySQL, điều phối bằng Docker Compose với phân tách lưu trữ công khai/riêng tư.',
        },
        developmentChallenges: [
          {
            en: 'Coordinating rich GSAP ScrollTrigger and Flip animations without hydration mismatches or layout shifts.',
            vi: 'Điều phối hệ thống animation GSAP ScrollTrigger và Flip mượt mà mà không gây lỗi hydration hoặc dịch chuyển bố cục.',
          },
        ],
        solutions: [
          {
            en: 'Centralized GSAP context cleanup hooks, prefers-reduced-motion guards, and CSS-token theme initialization before hydration.',
            vi: 'Tập trung quản lý vòng đời gsap.context(), tôn trọng prefers-reduced-motion và khởi tạo theme trước khi hydrate.',
          },
        ],
        results: [
          {
            en: 'Delivered a clean, extensible frontend ready to connect directly to the Express.js production backend.',
            vi: 'Hoàn thiện kiến trúc Frontend sạch, dễ mở rộng và sẵn sàng kết nối trực tiếp với Backend Express.js.',
          },
        ],
      },
      media: [],
    },
  ],
  experiences: [
    {
      id: 'exp-1',
      organization: '[Organization / Project Team — Update in Admin]',
      role: {
        en: 'Full-stack Web Developer (Placeholder)',
        vi: 'Full-stack Web Developer (Nội dung mẫu)',
      },
      period: 'TBD – Present',
      location: { en: 'Vietnam', vi: 'Việt Nam' },
      summary: {
        en: 'Replace this entry with verified work history, internships, or freelance engagements via Admin -> Experience.',
        vi: 'Thay thế mục này bằng kinh nghiệm làm việc, thực tập hoặc dự án thực tế tại Admin -> Kinh nghiệm.',
      },
      responsibilities: [
        {
          en: 'Analyze functional requirements and translate business workflows into frontend and backend modules.',
          vi: 'Phân tích yêu cầu nghiệp vụ và chuyển hóa thành các phân hệ Frontend và Backend.',
        },
        {
          en: 'Implement responsive React / Next.js interfaces connected to typed REST APIs and SQL databases.',
          vi: 'Xây dựng giao diện React / Next.js responsive kết nối REST API và cơ sở dữ liệu SQL.',
        },
      ],
      outcomes: [
        {
          en: '[Placeholder] Add verified deliverables and measurable impact only when confirmed.',
          vi: '[Nội dung mẫu] Chỉ bổ sung kết quả và số liệu đã được xác thực.',
        },
      ],
      sortOrder: 1,
      isPlaceholder: true,
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: '[University / College Name — Update in Admin]',
      degree: { en: 'Degree / Program (Placeholder)', vi: 'Bằng cấp / Chương trình (Nội dung mẫu)' },
      field: { en: 'Software Engineering / Information Technology', vi: 'Kỹ thuật phần mềm / Công nghệ thông tin' },
      period: 'TBD',
      details: {
        en: 'Update institution, graduation period, and relevant coursework in Admin -> Education.',
        vi: 'Cập nhật tên trường, niên khóa và chuyên ngành thực tế tại Admin -> Học vấn.',
      },
      sortOrder: 1,
      isPlaceholder: true,
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: '[Certification Title — Update in Admin]',
      issuer: '[Issuing Organization]',
      issueDate: 'TBD',
      credentialUrl: null,
      sortOrder: 1,
      isPlaceholder: true,
    },
  ],
  services: [
    {
      id: 'srv-design',
      slug: 'website-design',
      title: { en: 'Website Design', vi: 'Thiết kế Website' },
      summary: {
        en: 'Minimalist UI/UX systems, wireframes, responsive layouts, and coherent design tokens tailored to your brand.',
        vi: 'Hệ thống giao diện UI/UX tối giản, wireframe, bố cục responsive và Design Token đồng nhất thương hiệu.',
      },
      description: {
        en: 'Information architecture, visual hierarchy, and high-contrast responsive interfaces built for clarity, conversion, and accessibility.',
        vi: 'Thiết kế kiến trúc thông tin, phân cấp thị giác và giao diện responsive chú trọng sự rõ ràng, khả năng chuyển đổi và chuẩn truy cập.',
      },
      deliverables: [
        { en: 'Sitemap and page-level wireframe architecture', vi: 'Cấu trúc sitemap và wireframe chi tiết từng trang' },
        { en: 'Consistent Design System & typography tokens', vi: 'Hệ thống Design Token màu sắc, typography và component' },
        { en: 'Desktop, tablet, and mobile responsive specifications', vi: 'Thiết kế tương thích đầy đủ Desktop, Tablet và Mobile' },
      ],
      processSteps: [
        { en: 'Brand & audience discovery', vi: 'Tìm hiểu thương hiệu và người dùng mục tiêu' },
        { en: 'Wireframing & content hierarchy', vi: 'Dựng cấu trúc nội dung và phân cấp thông tin' },
        { en: 'Interactive visual refinement', vi: 'Hoàn thiện giao diện và tương tác chi tiết' },
      ],
      visible: true,
      sortOrder: 1,
    },
    {
      id: 'srv-development',
      slug: 'web-development',
      title: { en: 'Web Development', vi: 'Lập trình Website' },
      summary: {
        en: 'Full-stack web applications with Next.js, TypeScript, Express.js, REST APIs, and relational databases.',
        vi: 'Phát triển ứng dụng web Full-stack với Next.js, TypeScript, Express.js, REST API và cơ sở dữ liệu quan hệ.',
      },
      description: {
        en: 'Clean, maintainable codebases covering public storefronts, bilingual sites, interactive animations, admin dashboards, and lightweight CRM workflows.',
        vi: 'Mã nguồn sạch, dễ bảo trì cho website giới thiệu, hệ thống song ngữ, trang quản trị Admin và quy trình CRM thu gọn.',
      },
      deliverables: [
        { en: 'Type-safe Next.js Frontend with SEO & Core Web Vitals optimization', vi: 'Frontend Next.js chuẩn TypeScript tối ưu SEO và tốc độ tải' },
        { en: 'Express.js REST API with validation and role-based access control', vi: 'Backend Express.js REST API kèm xác thực và phân quyền chặt chẽ' },
        { en: 'Relational database schema, migrations, and documentation', vi: 'Thiết kế cơ sở dữ liệu, migration và tài liệu kỹ thuật' },
      ],
      processSteps: [
        { en: 'Technical architecture & API contract', vi: 'Chốt kiến trúc kỹ thuật và API contract' },
        { en: 'Iterative frontend & backend implementation', vi: 'Phát triển song song Frontend & Backend theo mốc' },
        { en: 'Automated checks & cross-device QA', vi: 'Kiểm thử chức năng và tương thích đa thiết bị' },
      ],
      visible: true,
      sortOrder: 2,
    },
    {
      id: 'srv-deployment',
      slug: 'website-deployment',
      title: { en: 'Website Deployment', vi: 'Triển khai Website' },
      summary: {
        en: 'Production VPS setup using Docker Compose, Nginx reverse proxy, HTTPS/TLS, and automated CI/CD.',
        vi: 'Triển khai thực tế trên VPS với Docker Compose, Nginx reverse proxy, chứng chỉ HTTPS và CI/CD tự động.',
      },
      description: {
        en: 'Reliable infrastructure configuration with isolated networks, persistent volumes, security headers, health checks, and documented rollback procedures.',
        vi: 'Cấu hình hạ tầng ổn định với mạng nội bộ tách biệt, lưu trữ bền vững, cấu hình bảo mật, health check và quy trình rollback.',
      },
      deliverables: [
        { en: 'Docker Compose production stack & environment configuration', vi: 'Cấu hình Docker Compose và tách biệt biến môi trường' },
        { en: 'Nginx reverse proxy with automated HTTPS certificates', vi: 'Cấu hình Nginx reverse proxy kèm chứng chỉ HTTPS tự động' },
        { en: 'GitHub Actions CI/CD workflow & backup checklist', vi: 'Quy trình CI/CD GitHub Actions và kế hoạch sao lưu dữ liệu' },
      ],
      processSteps: [
        { en: 'Server resource & security hardening', vi: 'Đánh giá tài nguyên và bảo mật máy chủ' },
        { en: 'Containerized deployment & DNS/TLS setup', vi: 'Triển khai container, trỏ tên miền và cấp HTTPS' },
        { en: 'Health monitoring & handover guide', vi: 'Kiểm tra ổn định và bàn giao tài liệu vận hành' },
      ],
      visible: true,
      sortOrder: 3,
    },
    {
      id: 'srv-maintenance',
      slug: 'website-maintenance',
      title: { en: 'Website Maintenance', vi: 'Bảo trì Website' },
      summary: {
        en: 'Ongoing technical support, dependency updates, backup verification, performance audits, and feature enhancements.',
        vi: 'Hỗ trợ kỹ thuật định kỳ, cập nhật bảo mật, kiểm tra sao lưu, tối ưu hiệu năng và nâng cấp tính năng.',
      },
      description: {
        en: 'Keep production websites fast, secure, and dependable after launch with proactive monitoring and structured change management.',
        vi: 'Duy trì website vận hành ổn định, an toàn và mượt mà sau khi ra mắt thông qua giám sát định kỳ và bảo trì có kế hoạch.',
      },
      deliverables: [
        { en: 'Scheduled dependency, OS, and security patch updates', vi: 'Cập nhật thư viện, hệ thống và bản vá bảo mật định kỳ' },
        { en: 'Database & upload backup verification', vi: 'Kiểm tra tính toàn vẹn của bản sao lưu dữ liệu và tệp' },
        { en: 'Performance diagnostics and incremental improvements', vi: 'Đánh giá hiệu năng và tối ưu theo nhu cầu thực tế' },
      ],
      processSteps: [
        { en: 'Baseline health & log review', vi: 'Rà soát hiện trạng hệ thống và nhật ký lỗi' },
        { en: 'Scheduled maintenance window', vi: 'Thực hiện cập nhật và kiểm thử an toàn' },
        { en: 'Status summary & recommendations', vi: 'Báo cáo tình trạng và đề xuất tối ưu' },
      ],
      visible: true,
      sortOrder: 4,
    },
  ],
  cvVersions: [
    {
      id: 'cv-en-1',
      locale: 'en',
      version: 'v1.0 (Draft)',
      fileName: 'Tran_Ngoc_Minh_CV_EN.pdf',
      fileUrl: null,
      fileSizeBytes: 0,
      isCurrent: true,
      downloadsCount: 0,
      publishedAt: null,
    },
    {
      id: 'cv-vi-1',
      locale: 'vi',
      version: 'v1.0 (Bản nháp)',
      fileName: 'Tran_Ngoc_Minh_CV_VI.pdf',
      fileUrl: null,
      fileSizeBytes: 0,
      isCurrent: true,
      downloadsCount: 0,
      publishedAt: null,
    },
  ],
  github: {
    username: null,
    profileUrl: null,
    available: false,
    fallbackReason: 'GitHub username has not been configured on the backend yet.',
    publicRepos: null,
    followers: null,
    recentCommitsCount: null,
    lastUpdatedAt: null,
    topLanguages: [],
    recentRepos: [],
  },
  customers: [
    {
      id: 'cust-dev-1',
      name: 'Nguyen Van A (Dev Sample)',
      email: 'client.sample@example.com',
      phone: '+84 900 000 000',
      inquiriesCount: 1,
      createdAt: '2026-12-18T08:30:00.000Z',
      lastInquiryAt: '2026-12-18T08:30:00.000Z',
    },
  ],
  inquiries: [
    {
      id: 'inq-dev-1',
      customerId: 'cust-dev-1',
      customerName: 'Nguyen Van A (Dev Sample)',
      customerEmail: 'client.sample@example.com',
      customerPhone: '+84 900 000 000',
      serviceId: 'srv-development',
      serviceTitle: 'Web Development',
      type: 'project_brief',
      status: 'new',
      brief:
        '[Dev Sample Brief] Looking for a bilingual corporate website with an admin dashboard and inquiry workflow.',
      estimatedBudget: '25 – 40M VND (Estimate)',
      desiredTimeline: '6 weeks',
      createdAt: '2026-12-18T08:30:00.000Z',
      updatedAt: '2026-12-18T08:30:00.000Z',
      attachments: [],
      notes: [
        {
          id: 'note-dev-1',
          inquiryId: 'inq-dev-1',
          content: 'Development sample record to verify CRM detail panel and status transitions.',
          createdAt: '2026-12-18T09:00:00.000Z',
        },
      ],
      statusHistory: [
        {
          id: 'hist-dev-1',
          inquiryId: 'inq-dev-1',
          fromStatus: null,
          toStatus: 'new',
          note: 'Initial inquiry submitted',
          changedAt: '2026-12-18T08:30:00.000Z',
        },
      ],
    },
  ],
  media: [],
  seo: [
    {
      id: 'seo-home-en',
      route: '/',
      locale: 'en',
      metaTitle: 'Trần Ngọc Minh — Full-stack Web Developer',
      metaDescription:
        'Personal portfolio, case studies, technical stack, and web development services by Trần Ngọc Minh.',
      ogImage: null,
      noIndex: false,
    },
    {
      id: 'seo-home-vi',
      route: '/',
      locale: 'vi',
      metaTitle: 'Trần Ngọc Minh — Full-stack Web Developer',
      metaDescription:
        'Portfolio cá nhân, Case Study dự án, năng lực kỹ thuật và dịch vụ phát triển website của Trần Ngọc Minh.',
      ogImage: null,
      noIndex: false,
    },
    {
      id: 'seo-projects-en',
      route: '/projects',
      locale: 'en',
      metaTitle: 'Projects & Case Studies — Trần Ngọc Minh',
      metaDescription:
        'Selected full-stack web engineering case studies covering architecture, business problems, and technical solutions.',
      ogImage: null,
      noIndex: false,
    },
    {
      id: 'seo-services-en',
      route: '/services',
      locale: 'en',
      metaTitle: 'Web Design, Development & Deployment Services — Trần Ngọc Minh',
      metaDescription:
        'End-to-end website design, full-stack development, VPS deployment, and ongoing maintenance.',
      ogImage: null,
      noIndex: false,
    },
  ],
  settings: {
    siteName: 'Trần Ngọc Minh',
    domain: 'tranngocminh.com',
    defaultLocale: 'en',
    contactEmail: 'contact@tranngocminh.com',
    telegramEnabled: false,
    telegramStatus: 'not_configured',
    maxUploadSizeMb: 10,
    allowedUploadTypes: ['application/pdf', 'image/png', 'image/jpeg'],
    privacyRetentionDays: 365,
    featuredProjectsLimit: 3,
  },
  notifications: [
    {
      id: 'notif-dev-1',
      inquiryId: 'inq-dev-1',
      channel: 'admin',
      title: 'New Inquiry (Dev Sample)',
      message: 'Nguyen Van A submitted a Web Development project brief.',
      status: 'unread',
      attempts: 1,
      createdAt: '2026-12-18T08:30:05.000Z',
    },
  ],
  dashboard: {
    range: '30d',
    timezone: 'Asia/Ho_Chi_Minh',
    kpis: {
      pageViews: 0,
      sessions: 0,
      projectViews: 0,
      cvDownloads: 0,
      newLeads: 1,
      conversionRate: null, // Sample size 0 => N/A per BA Section 7.1
    },
    trafficSeries: [
      { date: 'Day 1', pageViews: 0, sessions: 0, leads: 0 },
      { date: 'Day 2', pageViews: 0, sessions: 0, leads: 0 },
      { date: 'Day 3', pageViews: 0, sessions: 0, leads: 0 },
      { date: 'Day 4', pageViews: 0, sessions: 0, leads: 0 },
      { date: 'Day 5', pageViews: 0, sessions: 0, leads: 0 },
      { date: 'Day 6', pageViews: 0, sessions: 0, leads: 1 },
      { date: 'Today', pageViews: 0, sessions: 0, leads: 0 },
    ],
    trafficSources: [{ source: 'Direct / Unknown', sessions: 0 }],
    devices: [
      { device: 'Desktop', sessions: 0 },
      { device: 'Mobile', sessions: 0 },
      { device: 'Tablet', sessions: 0 },
    ],
    popularProjects: [],
    popularServices: [{ serviceId: 'srv-development', title: 'Web Development', inquiries: 1 }],
    leadsByStatus: [
      { status: 'new', count: 1 },
      { status: 'consulting', count: 0 },
      { status: 'quoted', count: 0 },
      { status: 'in_progress', count: 0 },
      { status: 'completed', count: 0 },
      { status: 'cancelled', count: 0 },
    ],
    recentInquiries: [],
    notifications: [],
  },
};
