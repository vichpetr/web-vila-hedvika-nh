export const languages = {
  cs: 'Čeština',
  en: 'English',
};

export const defaultLang = 'cs';

export const ui = {
  cs: {
    'nav.home': 'Domů',
    'nav.gallery': 'Galerie',
    'nav.booking': 'Rezervace',
    'nav.rules': 'Podmínky & Ceník',
    'nav.admin': 'Administrace',
    'nav.manageReservations': 'Správa rezervací',
    'hero.title': 'Vila Hedvika',
    'hero.subtitle': 'Vracíme zdraví vaší stavbě.',
    'booking.from': 'Od',
    'booking.to': 'Do',
    'booking.firstName': 'Jméno',
    'booking.lastName': 'Příjmení',
    'booking.email': 'Email',
    'booking.phone': 'Telefon',
    'booking.submit': 'Rezervovat',
    'booking.success': 'Rezervace byla úspěšně odeslána!',
    'booking.error': 'Došlo k chybě při rezervaci.',
    'booking.checkAvailability': 'Ověřit dostupnost',
  },
  en: {
    'nav.home': 'Home',
    'nav.gallery': 'Gallery',
    'nav.booking': 'Booking',
    'nav.rules': 'Rules & Prices',
    'rules.included': 'Included in price',
    'rules.extra': 'For extra payment',
    'nav.admin': 'Administration',
    'nav.manageReservations': 'Manage reservation',
    'hero.title': 'Vila Hedvika',
    'hero.subtitle': 'Restoring health to your building.',
    'booking.from': 'From',
    'booking.to': 'To',
    'booking.firstName': 'First Name',
    'booking.lastName': 'Last Name',
    'booking.email': 'Email',
    'booking.phone': 'Phone',
    'booking.submit': 'Book Now',
    'booking.success': 'Reservation successfully sent!',
    'booking.error': 'An error occurred during booking.',
    'booking.checkAvailability': 'Check Availability',
    'booking.occupiedRangeError': 'The selected date range contains already occupied days.',
    'booking.totalPrice': 'Total Price',
    'booking.perNight': 'per night',
    'admin.variableSymbol': 'Variable Symbol',
    'admin.price': 'Price',
  },
} as const;
;

