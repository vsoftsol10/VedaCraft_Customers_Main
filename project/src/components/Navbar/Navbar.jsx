// import { Link } from 'react-router-dom';
// import { useTranslation } from 'react-i18next';
// const navItems = [
//     { labelKey: 'nav.eco', href: '/eco' },
//     { labelKey: 'nav.wellness', href: '/wellness' },
//     { labelKey: 'nav.food', href: '/food' },
//     { labelKey: 'nav.craft', href: '/craft' },
//     { labelKey: 'nav.fashion', href: '/fashion' },
//     { labelKey: 'nav.decor', href: '/decor' },
//     { labelKey: 'nav.seller', href: '#' },
// ];
// export default function Navbar() {
//     const { t } = useTranslation();
//     return (<nav className="bg-white border-b border-gray-200 shadow-sm">
//       <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
//         <ul className="flex items-center justify-center gap-6 md:gap-10 overflow-x-auto scrollbar-hide">
//           {navItems.map((item) => (<li key={item.labelKey} className="flex-shrink-0">
//               <Link to={item.href} className="block px-5 py-3 text-sm font-medium text-gray-700 hover:text-green-600 hover:border-b-2 hover:border-green-500 transition-all whitespace-nowrap">
//                 {t(item.labelKey)}
//               </Link>
//             </li>))}
//         </ul>
//       </div>
//     </nav>);
// }

// import { NavLink } from 'react-router-dom';
// import { useTranslation } from 'react-i18next';

// const navItems = [
//   { labelKey: 'nav.home', href: '/' },

//   { labelKey: 'nav.eco', href: '/eco' },
//   { labelKey: 'nav.wellness', href: '/wellness' },
//   { labelKey: 'nav.food', href: '/food' },
//   { labelKey: 'nav.craft', href: '/craft' },
//   { labelKey: 'nav.fashion', href: '/fashion' },
//   { labelKey: 'nav.decor', href: '/decor' },
//   { labelKey: 'nav.seller', href: '#' },
// ];

// export default function Navbar() {
//   const { t } = useTranslation();

//   return (
//     <nav className="bg-white border-b border-gray-200 shadow-sm">
//       <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
//         <ul className="flex items-center justify-center gap-6 md:gap-10 overflow-x-auto scrollbar-hide">
//           {navItems.map((item) => (
//             <li key={item.labelKey} className="flex-shrink-0">
//               {item.href === '#' ? (
//                 <a
//                   href={item.href}
//                   className="block px-5 py-3 text-sm font-medium text-gray-700 hover:text-green-600 hover:border-b-2 hover:border-green-500 transition-all whitespace-nowrap"
//                 >
//                   {t(item.labelKey)}
//                 </a>
//               ) : (
//                 <NavLink
//                   to={item.href}
//                   end={item.href === '/'} // This makes the link end at the root
//                   className={({ isActive }) =>
//                     `block px-5 py-3 text-sm font-medium transition-all whitespace-nowrap ${
//                       isActive
//                         ? 'text-green-600 border-b-2 border-green-500'
//                         : 'text-gray-700 hover:text-green-600 hover:border-b-2 hover:border-green-500'
//                     }`
//                   }
//                 >
//                   {t(item.labelKey)}
//                 </NavLink>
//               )}
//             </li>
//           ))}
//         </ul>
//       </div>
//     </nav>
//   );
// }


// import { NavLink } from 'react-router-dom';
// import { useTranslation } from 'react-i18next';

// const navItems = [
//   { labelKey: 'nav.home', href: '/' },
//   { labelKey: 'nav.eco', href: '/eco' },
//   { labelKey: 'nav.wellness', href: '/wellness' },
//   { labelKey: 'nav.food', href: '/food' },
//   { labelKey: 'nav.craft', href: '/craft' },
//   { labelKey: 'nav.fashion', href: '/fashion' },
//   { labelKey: 'nav.decor', href: '/decor' },
//   { labelKey: 'nav.seller', href: '#' },
// ];

// export default function Navbar() {
//   const { t } = useTranslation();

//   const linkClass = ({ isActive }) =>
//     `block px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 text-sm font-medium transition-all whitespace-nowrap ${
//       isActive
//         ? 'text-green-600 border-b-2 border-green-500'
//         : 'text-gray-700 hover:text-green-600 hover:border-b-2 hover:border-green-500'
//     }`;

//   return (
//     <nav className="bg-white border-b border-gray-200 shadow-sm relative z-40">
//       <div className="w-full px-3 sm:px-6 lg:px-8 xl:px-12">
//         {/* <ul className="flex items-center gap-1 sm:gap-4 lg:gap-8 overflow-x-auto scrollbar-hide"> */}
// <ul className="flex items-center gap-1 sm:gap-4 lg:gap-8 overflow-x-auto scrollbar-hide justify-start sm:justify-center">
//           {navItems.map((item) => (
//             <li key={item.labelKey} className="flex-shrink-0">
//               {item.href === '#' ? (
                
//                  <a href={item.href}
//                   className="block px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3 text-sm font-medium text-gray-700 hover:text-green-600 hover:border-b-2 hover:border-green-500 transition-all whitespace-nowrap"
//                 >
//                   {t(item.labelKey)}
//                 </a>
//               ) : (
//                 <NavLink to={item.href} end={item.href === '/'} className={linkClass}>
//                   {t(item.labelKey)}
//                 </NavLink>
//               )}
//             </li>
//           ))}
//         </ul>
//       </div>
//     </nav>
//   );
// }

import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

function NavIcon({ id, isActive }) {
  const stroke = isActive ? '#1B5E20' : '#1F2937';
  const accent = isActive ? '#4E9F3D' : '#F5B027';
  const leafFill = isActive ? '#1B5E20' : '#4E9F3D';

  switch (id) {
    case 'home':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" />
          <path d="M9 21v-6h6v6" fill={accent} fillOpacity="0.85" />
        </svg>
      );
    case 'eco':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 4C11 4 5 9 5 17c0 1.5.5 2.5 1.5 3.5C14.5 20.5 20 14.5 19 4z" fill={leafFill} fillOpacity="0.22" />
          <path d="M5 20c3-4 7-7 12-10" stroke={leafFill} />
        </svg>
      );
    case 'wellness':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20.5s-7-4.5-8.5-9A5 5 0 0 1 12 6.5a5 5 0 0 1 8.5 5c-1.5 4.5-8.5 9-8.5 9z" fill={accent} fillOpacity="0.28" />
          <path d="M7.5 12h2l1.5-2.5 2 5 1.5-2.5h2" stroke={leafFill} />
        </svg>
      );
    case 'food':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h16a7 7 0 0 1-14 0H4z" fill={accent} fillOpacity="0.35" />
          <path d="M8 19h8" />
          <path d="M12 5c2.5 0 4 1.5 4 4H8c0-2.5 1.5-4 4-4z" stroke={leafFill} />
        </svg>
      );
    case 'craft':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 4h8l-1 3c2.5 1.5 3.5 4 3 7-.5 3-2.5 6-6 6s-5.5-3-6-6c-.5-3 .5-5.5 3-7L8 4z" />
          <path d="M6.5 13h11" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 'fashion':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 4l4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3z" />
          <path d="M8 17h8v3H8z" fill={accent} fillOpacity="0.75" stroke="none" />
        </svg>
      );
    case 'decor':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 12l2-7h6l2 7H7z" fill={accent} fillOpacity="0.75" />
          <path d="M12 12v8M8.5 20h7" />
        </svg>
      );
    case 'seller':
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l1.5-4.5h15L21 9a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-4 0 2.5 2.5 0 0 1-4 0 2.5 2.5 0 0 1-5 0z" fill={leafFill} fillOpacity="0.25" />
          <path d="M5 11.5V20h14v-8.5" />
          <path d="M9.5 20v-5h5v5" stroke={accent} />
        </svg>
      );
  }
}

const navItems = [
  { id: 'home', labelKey: 'nav.home', href: '/' },
  { id: 'eco', labelKey: 'nav.eco', href: '/eco' },
  { id: 'wellness', labelKey: 'nav.wellness', href: '/wellness' },
  { id: 'food', labelKey: 'nav.food', href: '/food' },
  { id: 'craft', labelKey: 'nav.craft', href: '/craft' },
  { id: 'fashion', labelKey: 'nav.fashion', href: '/fashion' },
  { id: 'decor', labelKey: 'nav.decor', href: '/decor' },
  { id: 'seller', labelKey: 'nav.seller', href: '/seller' },
];

export default function Navbar() {
  const { t } = useTranslation();

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm relative z-40">
      <div className="w-full px-3 sm:px-6 lg:px-8 xl:px-12">
        <ul className="flex items-center gap-1 sm:gap-4 lg:gap-8 overflow-x-auto scrollbar-hide justify-start sm:justify-center">
          {navItems.map(({ id, labelKey, href }) => (
            <li key={labelKey} className="flex-shrink-0">
              <NavLink
                to={href}
                end={href === '/'}
                className={({ isActive }) =>
                  `group flex flex-col items-center gap-0.5 px-3 sm:px-4 lg:px-5 py-2 text-xs sm:text-sm font-medium transition-all whitespace-nowrap border-b-2 ${
                    isActive
                      ? 'text-[#1B5E20] border-[#1B5E20] font-semibold'
                      : 'text-gray-700 border-transparent hover:text-[#1B5E20] hover:border-green-500'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="transition-transform duration-150 group-hover:-translate-y-0.5">
                      <NavIcon id={id} isActive={isActive} />
                    </span>
                    <span>{t(labelKey)}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}