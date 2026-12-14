// country.ts
export interface Country {
  name: string;
  code: string;
  pattern: RegExp;
}

export const COUNTRIES: Country[] = [
  { name: "United Arab Emirates", code: "+971", pattern: /^[0-9]{9}$/ },
  { name: "India", code: "+91", pattern: /^[0-9]{10}$/ },
  { name: "Afghanistan", code: "+93", pattern: /^[0-9]{9}$/ },
  { name: "Albania", code: "+355", pattern: /^[0-9]{9}$/ },
  { name: "Algeria", code: "+213", pattern: /^[0-9]{9}$/ },
  { name: "Andorra", code: "+376", pattern: /^[0-9]{6}$/ },
  { name: "Angola", code: "+244", pattern: /^[0-9]{9}$/ },
  { name: "Antigua and Barbuda", code: "+1-268", pattern: /^[0-9]{7}$/ },
  { name: "Argentina", code: "+54", pattern: /^[0-9]{10}$/ },
  { name: "Armenia", code: "+374", pattern: /^[0-9]{8}$/ },
  { name: "Australia", code: "+61", pattern: /^[0-9]{9}$/ },
  { name: "Austria", code: "+43", pattern: /^[0-9]{10,13}$/ },
  { name: "Azerbaijan", code: "+994", pattern: /^[0-9]{9}$/ },
  { name: "Bahamas", code: "+1-242", pattern: /^[0-9]{7}$/ },
  { name: "Bahrain", code: "+973", pattern: /^[0-9]{8}$/ },
  { name: "Bangladesh", code: "+880", pattern: /^[0-9]{10}$/ },
  { name: "Barbados", code: "+1-246", pattern: /^[0-9]{7}$/ },
  { name: "Belarus", code: "+375", pattern: /^[0-9]{9}$/ },
  { name: "Belgium", code: "+32", pattern: /^[0-9]{9}$/ },
  { name: "Belize", code: "+501", pattern: /^[0-9]{7}$/ },
  { name: "Benin", code: "+229", pattern: /^[0-9]{8}$/ },
  { name: "Bhutan", code: "+975", pattern: /^[0-9]{7,8}$/ },
  { name: "Bolivia", code: "+591", pattern: /^[0-9]{8}$/ },
  { name: "Bosnia and Herzegovina", code: "+387", pattern: /^[0-9]{8}$/ },
  { name: "Botswana", code: "+267", pattern: /^[0-9]{7,8}$/ },
  { name: "Brazil", code: "+55", pattern: /^[0-9]{10,11}$/ },
  { name: "Brunei", code: "+673", pattern: /^[0-9]{7}$/ },
  { name: "Bulgaria", code: "+359", pattern: /^[0-9]{9}$/ },
  { name: "Burkina Faso", code: "+226", pattern: /^[0-9]{8}$/ },
  { name: "Burundi", code: "+257", pattern: /^[0-9]{8}$/ },
  { name: "Cambodia", code: "+855", pattern: /^[0-9]{8,9}$/ },
  { name: "Cameroon", code: "+237", pattern: /^[0-9]{8}$/ },
  { name: "Canada", code: "+1", pattern: /^[0-9]{10}$/ },
  { name: "Cape Verde", code: "+238", pattern: /^[0-9]{7}$/ },
  { name: "Central African Republic", code: "+236", pattern: /^[0-9]{8}$/ },
  { name: "Chad", code: "+235", pattern: /^[0-9]{8}$/ },
  { name: "Chile", code: "+56", pattern: /^[0-9]{9}$/ },
  { name: "China", code: "+86", pattern: /^[0-9]{11}$/ },
  { name: "Colombia", code: "+57", pattern: /^[0-9]{10}$/ },
  { name: "Comoros", code: "+269", pattern: /^[0-9]{7}$/ },
  { name: "Costa Rica", code: "+506", pattern: /^[0-9]{8}$/ },
  { name: "Croatia", code: "+385", pattern: /^[0-9]{9}$/ },
  { name: "Cuba", code: "+53", pattern: /^[0-9]{8}$/ },
  { name: "Cyprus", code: "+357", pattern: /^[0-9]{8}$/ },
  { name: "Czech Republic", code: "+420", pattern: /^[0-9]{9}$/ },
  {
    name: "Democratic Republic of the Congo",
    code: "+243",
    pattern: /^[0-9]{9}$/,
  },
  { name: "Denmark", code: "+45", pattern: /^[0-9]{8}$/ },
  { name: "Djibouti", code: "+253", pattern: /^[0-9]{8}$/ },
  { name: "Dominica", code: "+1-767", pattern: /^[0-9]{7}$/ },
  {
    name: "Dominican Republic",
    code: "+1-809, +1-829, +1-849",
    pattern: /^[0-9]{7}$/,
  },
  { name: "East Timor", code: "+670", pattern: /^[0-9]{7,8}$/ },
  { name: "Ecuador", code: "+593", pattern: /^[0-9]{9}$/ },
  { name: "Egypt", code: "+20", pattern: /^[0-9]{10}$/ },
  { name: "El Salvador", code: "+503", pattern: /^[0-9]{8}$/ },
  { name: "Equatorial Guinea", code: "+240", pattern: /^[0-9]{9}$/ },
  { name: "Eritrea", code: "+291", pattern: /^[0-9]{7}$/ },
  { name: "Estonia", code: "+372", pattern: /^[0-9]{7,8}$/ },
  { name: "Eswatini", code: "+268", pattern: /^[0-9]{8}$/ },
  { name: "Ethiopia", code: "+251", pattern: /^[0-9]{9}$/ },
  { name: "Faroe Islands", code: "+298", pattern: /^[0-9]{6}$/ },
  { name: "Fiji", code: "+679", pattern: /^[0-9]{7}$/ },
  { name: "Finland", code: "+358", pattern: /^[0-9]{9,10}$/ },
  { name: "France", code: "+33", pattern: /^[0-9]{9}$/ },
  { name: "Gabon", code: "+241", pattern: /^[0-9]{8}$/ },
  { name: "Gambia", code: "+220", pattern: /^[0-9]{7}$/ },
  { name: "Georgia", code: "+995", pattern: /^[0-9]{9}$/ },
  { name: "Germany", code: "+49", pattern: /^[0-9]{10,11}$/ },
  { name: "Ghana", code: "+233", pattern: /^[0-9]{9}$/ },
  { name: "Greece", code: "+30", pattern: /^[0-9]{10}$/ },
  { name: "Greenland", code: "+299", pattern: /^[0-9]{6}$/ },
  { name: "Grenada", code: "+1-473", pattern: /^[0-9]{7}$/ },
  { name: "Guatemala", code: "+502", pattern: /^[0-9]{8}$/ },
  { name: "Guinea", code: "+224", pattern: /^[0-9]{9}$/ },
  { name: "Guinea-Bissau", code: "+245", pattern: /^[0-9]{7}$/ },
  { name: "Guyana", code: "+592", pattern: /^[0-9]{7}$/ },
  { name: "Haiti", code: "+509", pattern: /^[0-9]{8}$/ },
  { name: "Honduras", code: "+504", pattern: /^[0-9]{8}$/ },
  { name: "Hong Kong", code: "+852", pattern: /^[0-9]{8}$/ },
  { name: "Hungary", code: "+36", pattern: /^[0-9]{9}$/ },
  { name: "Iceland", code: "+354", pattern: /^[0-9]{7,9}$/ },
  { name: "Indonesia", code: "+62", pattern: /^[0-9]{9,12}$/ },
  { name: "Iran", code: "+98", pattern: /^[0-9]{10}$/ },
  { name: "Iraq", code: "+964", pattern: /^[0-9]{10}$/ },
  { name: "Ireland", code: "+353", pattern: /^[0-9]{9}$/ },
  { name: "Israel", code: "+972", pattern: /^[0-9]{9}$/ },
  { name: "Italy", code: "+39", pattern: /^[0-9]{9,10}$/ },
  { name: "Ivory Coast", code: "+225", pattern: /^[0-9]{10}$/ },
  { name: "Jamaica", code: "+1-876", pattern: /^[0-9]{7}$/ },
  { name: "Japan", code: "+81", pattern: /^[0-9]{10}$/ },
  { name: "Jordan", code: "+962", pattern: /^[0-9]{9}$/ },
  { name: "Kazakhstan", code: "+7", pattern: /^[0-9]{10}$/ },
  { name: "Kenya", code: "+254", pattern: /^[0-9]{9}$/ },
  { name: "Kiribati", code: "+686", pattern: /^[0-9]{5}$/ },
  { name: "Kosovo", code: "+383", pattern: /^[0-9]{8}$/ },
  { name: "Kuwait", code: "+965", pattern: /^[0-9]{8}$/ },
  { name: "Kyrgyzstan", code: "+996", pattern: /^[0-9]{9}$/ },
  { name: "Laos", code: "+856", pattern: /^[0-9]{10}$/ },
  { name: "Latvia", code: "+371", pattern: /^[0-9]{8}$/ },
  { name: "Lebanon", code: "+961", pattern: /^[0-9]{7,8}$/ },
  { name: "Lesotho", code: "+266", pattern: /^[0-9]{8}$/ },
  { name: "Liberia", code: "+231", pattern: /^[0-9]{7,8}$/ },
  { name: "Libya", code: "+218", pattern: /^[0-9]{9}$/ },
  { name: "Liechtenstein", code: "+423", pattern: /^[0-9]{7}$/ },
  { name: "Lithuania", code: "+370", pattern: /^[0-9]{8}$/ },
  { name: "Luxembourg", code: "+352", pattern: /^[0-9]{9}$/ },
  { name: "Macau", code: "+853", pattern: /^[0-9]{8}$/ },
  { name: "Madagascar", code: "+261", pattern: /^[0-9]{9}$/ },
  { name: "Malawi", code: "+265", pattern: /^[0-9]{9}$/ },
  { name: "Malaysia", code: "+60", pattern: /^[0-9]{9,10}$/ },
  { name: "Maldives", code: "+960", pattern: /^[0-9]{7}$/ },
  { name: "Mali", code: "+223", pattern: /^[0-9]{8}$/ },
  { name: "Malta", code: "+356", pattern: /^[0-9]{8}$/ },
  { name: "Marshall Islands", code: "+692", pattern: /^[0-9]{7}$/ },
  { name: "Mauritania", code: "+222", pattern: /^[0-9]{8}$/ },
  { name: "Mauritius", code: "+230", pattern: /^[0-9]{7}$/ },
  { name: "Mexico", code: "+52", pattern: /^[0-9]{10}$/ },
  { name: "Micronesia", code: "+691", pattern: /^[0-9]{7}$/ },
  { name: "Moldova", code: "+373", pattern: /^[0-9]{8}$/ },
  { name: "Monaco", code: "+377", pattern: /^[0-9]{8,9}$/ },
  { name: "Mongolia", code: "+976", pattern: /^[0-9]{8}$/ },
  { name: "Montenegro", code: "+382", pattern: /^[0-9]{8}$/ },
  { name: "Morocco", code: "+212", pattern: /^[0-9]{9}$/ },
  { name: "Mozambique", code: "+258", pattern: /^[0-9]{9}$/ },
  { name: "Myanmar", code: "+95", pattern: /^[0-9]{8,10}$/ },
  { name: "Namibia", code: "+264", pattern: /^[0-9]{9}$/ },
  { name: "Nauru", code: "+674", pattern: /^[0-9]{7}$/ },
  { name: "Nepal", code: "+977", pattern: /^[0-9]{10}$/ },
  { name: "Netherlands", code: "+31", pattern: /^[0-9]{9}$/ },
  { name: "New Zealand", code: "+64", pattern: /^[0-9]{8,10}$/ },
  { name: "Nicaragua", code: "+505", pattern: /^[0-9]{8}$/ },
  { name: "Niger", code: "+227", pattern: /^[0-9]{8}$/ },
  { name: "Nigeria", code: "+234", pattern: /^[0-9]{10}$/ },
  { name: "North Korea", code: "+850", pattern: /^[0-9]{10}$/ },
  { name: "North Macedonia", code: "+389", pattern: /^[0-9]{8}$/ },
  { name: "Norway", code: "+47", pattern: /^[0-9]{8}$/ },
  { name: "Oman", code: "+968", pattern: /^[0-9]{8}$/ },
  { name: "Pakistan", code: "+92", pattern: /^[0-9]{10}$/ },
  { name: "Palau", code: "+680", pattern: /^[0-9]{7}$/ },
  { name: "Palestine", code: "+970", pattern: /^[0-9]{9}$/ },
  { name: "Panama", code: "+507", pattern: /^[0-9]{8}$/ },
  { name: "Papua New Guinea", code: "+675", pattern: /^[0-9]{8}$/ },
  { name: "Paraguay", code: "+595", pattern: /^[0-9]{9}$/ },
  { name: "Peru", code: "+51", pattern: /^[0-9]{9}$/ },
  { name: "Philippines", code: "+63", pattern: /^[0-9]{10}$/ },
  { name: "Poland", code: "+48", pattern: /^[0-9]{9}$/ },
  { name: "Portugal", code: "+351", pattern: /^[0-9]{9}$/ },
  { name: "Puerto Rico", code: "+1-787, +1-939", pattern: /^[0-9]{7}$/ },
  { name: "Qatar", code: "+974", pattern: /^[0-9]{8}$/ },
  { name: "Republic of the Congo", code: "+242", pattern: /^[0-9]{9}$/ },
  { name: "Romania", code: "+40", pattern: /^[0-9]{10}$/ },
  { name: "Russia", code: "+7", pattern: /^[0-9]{10}$/ },
  { name: "Rwanda", code: "+250", pattern: /^[0-9]{9}$/ },
  { name: "Saint Kitts and Nevis", code: "+1-869", pattern: /^[0-9]{7}$/ },
  { name: "Saint Lucia", code: "+1-758", pattern: /^[0-9]{7}$/ },
  {
    name: "Saint Vincent and the Grenadines",
    code: "+1-784",
    pattern: /^[0-9]{7}$/,
  },
  { name: "Samoa", code: "+685", pattern: /^[0-9]{5,7}$/ },
  { name: "San Marino", code: "+378", pattern: /^[0-9]{10}$/ },
  { name: "Sao Tome and Principe", code: "+239", pattern: /^[0-9]{7}$/ },
  { name: "Saudi Arabia", code: "+966", pattern: /^[0-9]{9}$/ },
  { name: "Senegal", code: "+221", pattern: /^[0-9]{9}$/ },
  { name: "Serbia", code: "+381", pattern: /^[0-9]{9}$/ },
  { name: "Seychelles", code: "+248", pattern: /^[0-9]{7}$/ },
  { name: "Sierra Leone", code: "+232", pattern: /^[0-9]{8}$/ },
  { name: "Singapore", code: "+65", pattern: /^[0-9]{8}$/ },
  { name: "Slovakia", code: "+421", pattern: /^[0-9]{9}$/ },
  { name: "Slovenia", code: "+386", pattern: /^[0-9]{8}$/ },
  { name: "Solomon Islands", code: "+677", pattern: /^[0-9]{7}$/ },
  { name: "Somalia", code: "+252", pattern: /^[0-9]{8}$/ },
  { name: "South Africa", code: "+27", pattern: /^[0-9]{9}$/ },
  { name: "South Korea", code: "+82", pattern: /^[0-9]{9,10}$/ },
  { name: "South Sudan", code: "+211", pattern: /^[0-9]{9}$/ },
  { name: "Spain", code: "+34", pattern: /^[0-9]{9}$/ },
  { name: "Sri Lanka", code: "+94", pattern: /^[0-9]{9}$/ },
  { name: "Sudan", code: "+249", pattern: /^[0-9]{9}$/ },
  { name: "Suriname", code: "+597", pattern: /^[0-9]{6,7}$/ },
  { name: "Sweden", code: "+46", pattern: /^[0-9]{9}$/ },
  { name: "Switzerland", code: "+41", pattern: /^[0-9]{9}$/ },
  { name: "Syria", code: "+963", pattern: /^[0-9]{9}$/ },
  { name: "Taiwan", code: "+886", pattern: /^[0-9]{9}$/ },
  { name: "Tajikistan", code: "+992", pattern: /^[0-9]{9}$/ },
  { name: "Tanzania", code: "+255", pattern: /^[0-9]{9}$/ },
  { name: "Thailand", code: "+66", pattern: /^[0-9]{9}$/ },
  { name: "Togo", code: "+228", pattern: /^[0-9]{8}$/ },
  { name: "Tonga", code: "+676", pattern: /^[0-9]{5}$/ },
  { name: "Trinidad and Tobago", code: "+1-868", pattern: /^[0-9]{7}$/ },
  { name: "Tunisia", code: "+216", pattern: /^[0-9]{8}$/ },
  { name: "Turkey", code: "+90", pattern: /^[0-9]{10}$/ },
  { name: "Turkmenistan", code: "+993", pattern: /^[0-9]{8}$/ },
  { name: "Tuvalu", code: "+688", pattern: /^[0-9]{5}$/ },
  { name: "Uganda", code: "+256", pattern: /^[0-9]{9}$/ },
  { name: "Ukraine", code: "+380", pattern: /^[0-9]{9}$/ },
  { name: "United Kingdom", code: "+44", pattern: /^[0-9]{10}$/ },
  { name: "United States", code: "+1", pattern: /^[0-9]{10}$/ },
  { name: "Uruguay", code: "+598", pattern: /^[0-9]{8}$/ },
  { name: "Uzbekistan", code: "+998", pattern: /^[0-9]{9}$/ },
  { name: "Vanuatu", code: "+678", pattern: /^[0-9]{5,7}$/ },
  { name: "Vatican City", code: "+379", pattern: /^[0-9]{10}$/ },
  { name: "Venezuela", code: "+58", pattern: /^[0-9]{10}$/ },
  { name: "Vietnam", code: "+84", pattern: /^[0-9]{9,10}$/ },
  { name: "Yemen", code: "+967", pattern: /^[0-9]{9}$/ },
  { name: "Zambia", code: "+260", pattern: /^[0-9]{9}$/ },
  { name: "Zimbabwe", code: "+263", pattern: /^[0-9]{9}$/ },
];

export function findCountryByPhoneNumber(
  phoneNumber: string,
): Country | undefined {
  // Extract the country code from the phone number
  const normalizedPhone = phoneNumber.replace(/\s/g, "");

  // Find the country with the longest matching code (to handle cases like +1 and +123)
  let matchedCountry: Country | undefined;
  let maxCodeLength = 0;

  for (const country of COUNTRIES) {
    // Handle countries with multiple codes (like Dominican Republic)
    const countryCodes = country.code.split(",").map((c) => c.trim());

    for (const code of countryCodes) {
      if (normalizedPhone.startsWith(code)) {
        // Prefer the longest matching code
        if (code.length > maxCodeLength) {
          maxCodeLength = code.length;
          matchedCountry = country;
        }
      }
    }
  }

  return matchedCountry;
}

export function extractLocalNumber(
  phoneNumber: string,
  country: Country,
): string {
  const normalizedPhone = phoneNumber.replace(/\s/g, "");

  // Find the longest matching code (handles countries with multiple codes)
  let maxCodeLength = 0;
  const countryCodes = country.code.split(",").map((c) => c.trim());

  for (const code of countryCodes) {
    if (normalizedPhone.startsWith(code) && code.length > maxCodeLength) {
      maxCodeLength = code.length;
    }
  }

  return maxCodeLength > 0
    ? normalizedPhone.substring(maxCodeLength)
    : phoneNumber;
}
