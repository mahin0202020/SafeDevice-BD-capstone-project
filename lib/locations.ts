export type BdArea = {
  area: string;
  district: string;
  label: string;
  thana: string;
};

export const BD_AREAS: BdArea[] = [
  { area: "Tongi", district: "Gazipur", label: "Tongi, Gazipur", thana: "Tongi West / East Thana" },
  { area: "Uttara", district: "Dhaka", label: "Uttara, Dhaka", thana: "Uttara West / Turag Thana" },
  { area: "Mirpur", district: "Dhaka", label: "Mirpur, Dhaka", thana: "Mirpur Model / Pallabi Thana" },
  { area: "Dhanmondi", district: "Dhaka", label: "Dhanmondi, Dhaka", thana: "Dhanmondi Thana" },
  { area: "Gulshan", district: "Dhaka", label: "Gulshan, Dhaka", thana: "Gulshan Thana" },
  { area: "Mohammadpur", district: "Dhaka", label: "Mohammadpur, Dhaka", thana: "Mohammadpur Thana" },
  { area: "Motijheel", district: "Dhaka", label: "Motijheel, Dhaka", thana: "Motijheel Thana" },
  { area: "Narayanganj Sadar", district: "Narayanganj", label: "Narayanganj Sadar, Narayanganj", thana: "Narayanganj Sadar Thana" },
  { area: "Kotwali", district: "Chattogram", label: "Kotwali, Chattogram", thana: "Chattogram Kotwali Thana" },
  { area: "Kotwali", district: "Sylhet", label: "Kotwali, Sylhet", thana: "Sylhet Kotwali Thana" },
  { area: "Boalia", district: "Rajshahi", label: "Boalia, Rajshahi", thana: "Boalia Thana" },
  { area: "Sonadanga", district: "Khulna", label: "Sonadanga, Khulna", thana: "Sonadanga Thana" },
];

export const DEVICE_CATEGORIES = [
  { value: "mobile", label: "Mobile Phone" },
  { value: "laptop", label: "Laptop" },
  { value: "tablet", label: "Tablet" },
  { value: "other", label: "Other Electronic Device" },
] as const;

export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number]["value"];
