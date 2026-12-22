import type { Listing } from "./listings";

// The same example homes the website shows, generated from its sample set.
export const sampleListings: Listing[] = [
 {
  "id": "1",
  "title": "Luxurious 3BR Apartment with City Views",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Kilimani",
  "price": 85000,
  "priceUnit": "/mo",
  "bedrooms": 3,
  "bathrooms": 2,
  "images": [
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Parking",
   "Gym",
   "Swimming Pool",
   "Security",
   "Backup Generator",
   "Fiber Internet"
  ],
  "nearbyLandmarks": [
   "Yaya Centre",
   "Junction Mall",
   "Nairobi Hospital"
  ],
  "description": "Spacious 3-bedroom apartment in the heart of Kilimani with stunning city views. Modern finishes, 24/7 security, and all amenities included.",
  "deposit": 85000,
  "furnished": false,
  "petFriendly": false,
  "size": "150 sqm"
 },
 {
  "id": "2",
  "title": "Modern 2BR with Pool Access",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Westlands",
  "estate": "Westlands",
  "price": 65000,
  "priceUnit": "/mo",
  "bedrooms": 2,
  "bathrooms": 2,
  "images": [
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Parking",
   "Swimming Pool",
   "CCTV",
   "Elevator",
   "Rooftop Terrace"
  ],
  "nearbyLandmarks": [
   "Sarit Centre",
   "The Hub",
   "Westgate"
  ],
  "description": "Beautiful 2-bedroom apartment in a secure complex with pool, gym, and rooftop terrace. Walking distance to Sarit Centre.",
  "deposit": 65000,
  "furnished": true,
  "petFriendly": true,
  "size": "110 sqm"
 },
 {
  "id": "3",
  "title": "Cozy Furnished Studio in Westlands",
  "type": "shortstay",
  "county": "Nairobi",
  "subcounty": "Westlands",
  "estate": "Westlands",
  "price": 4500,
  "priceUnit": "/night",
  "bedrooms": 1,
  "bathrooms": 1,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "WiFi",
   "Smart TV",
   "Kitchen",
   "Workspace",
   "Parking"
  ],
  "nearbyLandmarks": [
   "Sarit Centre",
   "Westlands CBD"
  ],
  "description": "Fully furnished studio perfect for short stays. Fast WiFi, smart TV, and fully equipped kitchen.",
  "stayRules": [
   "No smoking",
   "No parties",
   "Check-in: 2PM",
   "Check-out: 11AM",
   "Max 2 guests"
  ]
 },
 {
  "id": "4",
  "title": "Penthouse with Panoramic Views",
  "type": "shortstay",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Kilimani",
  "price": 12000,
  "priceUnit": "/night",
  "bedrooms": 3,
  "bathrooms": 3,
  "images": [
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Rooftop Terrace",
   "Jacuzzi",
   "BBQ Area",
   "WiFi",
   "Smart Home",
   "Concierge"
  ],
  "nearbyLandmarks": [
   "Prestige Plaza",
   "T-Mall",
   "Galleria"
  ],
  "description": "Stunning penthouse with 360° city views. Perfect for luxury getaways with rooftop jacuzzi and BBQ.",
  "stayRules": [
   "No smoking indoors",
   "Quiet hours: 10PM-7AM",
   "Check-in: 3PM",
   "Check-out: 12PM"
  ]
 },
 {
  "id": "5",
  "title": "Spacious 1BR in South B",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Makadara",
  "estate": "South B",
  "price": 30000,
  "priceUnit": "/mo",
  "bedrooms": 1,
  "bathrooms": 1,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Parking",
   "Security",
   "Water Tank",
   "Balcony"
  ],
  "nearbyLandmarks": [
   "Capital Centre",
   "Mater Hospital",
   "South B Shopping Centre"
  ],
  "description": "Well-maintained 1-bedroom apartment in a quiet neighborhood. Spacious rooms with ample natural light.",
  "deposit": 30000,
  "furnished": false,
  "petFriendly": false,
  "size": "55 sqm"
 },
 {
  "id": "6",
  "title": "Executive 2BR in Karen",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Lang'ata",
  "estate": "Karen",
  "price": 120000,
  "priceUnit": "/mo",
  "bedrooms": 2,
  "bathrooms": 2,
  "images": [
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Garden",
   "Parking",
   "Security",
   "Servant Quarter",
   "Backup Generator",
   "Borehole"
  ],
  "nearbyLandmarks": [
   "Karen Country Club",
   "The Hub Karen",
   "Galleria"
  ],
  "description": "Executive 2-bedroom apartment in serene Karen. Lush gardens, spacious rooms, and premium finishes.",
  "deposit": 120000,
  "furnished": true,
  "petFriendly": true,
  "size": "180 sqm"
 },
 {
  "id": "7",
  "title": "Beach View Studio in Nyali",
  "type": "shortstay",
  "county": "Mombasa",
  "subcounty": "Nyali",
  "estate": "Nyali",
  "price": 6500,
  "priceUnit": "/night",
  "bedrooms": 1,
  "bathrooms": 1,
  "images": [
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Ocean View",
   "WiFi",
   "Pool",
   "Beach Access",
   "AC",
   "Kitchen"
  ],
  "nearbyLandmarks": [
   "Nyali Beach",
   "City Mall Nyali",
   "Mombasa Marine Park"
  ],
  "description": "Wake up to ocean views in this beautifully furnished studio. Steps from Nyali Beach.",
  "stayRules": [
   "No smoking",
   "Check-in: 2PM",
   "Check-out: 11AM"
  ]
 },
 {
  "id": "8",
  "title": "Affordable Bedsitter in Roysambu",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Roysambu",
  "estate": "Roysambu",
  "price": 12000,
  "priceUnit": "/mo",
  "bedrooms": 1,
  "bathrooms": 1,
  "images": [
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": false,
  "featured": false,
  "available": true,
  "amenities": [
   "Water",
   "Security",
   "Tiled"
  ],
  "nearbyLandmarks": [
   "TRM",
   "Thika Road",
   "USIU"
  ],
  "description": "Clean and affordable bedsitter near TRM. Good for students and young professionals.",
  "deposit": 12000,
  "furnished": false,
  "petFriendly": false,
  "size": "25 sqm"
 },
 {
  "id": "9",
  "title": "Executive Furnished Suite — Diplomatic Area",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Westlands",
  "estate": "Gigiri",
  "price": 250000,
  "priceUnit": "/mo",
  "bedrooms": 3,
  "bathrooms": 3,
  "images": [
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Furnished",
   "Fiber Internet",
   "Backup Generator",
   "CCTV",
   "Concierge",
   "Gym",
   "Swimming Pool",
   "Servant Quarter"
  ],
  "nearbyLandmarks": [
   "UN Complex",
   "US Embassy",
   "Village Market"
  ],
  "description": "Fully serviced executive apartment in the heart of Gigiri diplomatic zone. Perfect for diplomats, NGO staff, and corporate expats. Includes weekly housekeeping and 24/7 concierge.",
  "deposit": 250000,
  "furnished": true,
  "petFriendly": true,
  "size": "220 sqm"
 },
 {
  "id": "10",
  "title": "Serviced Corporate Apartment — Upper Hill",
  "type": "rental",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Upper Hill",
  "price": 180000,
  "priceUnit": "/mo",
  "bedrooms": 2,
  "bathrooms": 2,
  "images": [
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Furnished",
   "Business Center",
   "Fiber Internet",
   "Gym",
   "Parking",
   "Backup Generator",
   "Rooftop Lounge"
  ],
  "nearbyLandmarks": [
   "KICC",
   "Kenyatta National Hospital",
   "Integrity Centre"
  ],
  "description": "Modern serviced apartment designed for corporate professionals. Fully furnished with business center access, meeting rooms, and premium amenities.",
  "deposit": 180000,
  "furnished": true,
  "petFriendly": false,
  "size": "130 sqm"
 },
 {
  "id": "11",
  "title": "Beachfront Executive Villa — Diani",
  "type": "shortstay",
  "county": "Kwale",
  "subcounty": "Msambweni",
  "estate": "Diani Beach",
  "price": 25000,
  "priceUnit": "/night",
  "bedrooms": 4,
  "bathrooms": 4,
  "images": [
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Ocean View",
   "Private Pool",
   "Chef",
   "WiFi",
   "AC",
   "Beach Access",
   "Security",
   "Parking"
  ],
  "nearbyLandmarks": [
   "Diani Beach",
   "Leopard Beach Resort",
   "Ukunda Airstrip"
  ],
  "description": "Luxury beachfront villa perfect for corporate retreats, diplomat vacations, and high-end getaways. Private pool, in-house chef, and direct beach access.",
  "stayRules": [
   "No smoking indoors",
   "Check-in: 2PM",
   "Check-out: 11AM",
   "Max 8 guests"
  ]
 },
 {
  "id": "12",
  "title": "Prime Shop Space — Moi Avenue",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Starehe",
  "estate": "CBD",
  "price": 80000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Street Frontage",
   "High Foot Traffic",
   "CCTV",
   "24hr Security Guard",
   "Signage Space",
   "Ground Floor",
   "Parking"
  ],
  "nearbyLandmarks": [
   "Kencom",
   "Archives",
   "City Market"
  ],
  "description": "High-visibility retail shop on Moi Avenue with excellent foot traffic. Ground floor, corner unit with large signage space. Ideal for fashion, electronics, or services.",
  "deposit": 160000,
  "size": "450 sqft",
  "commercialType": "shop"
 },
 {
  "id": "13",
  "title": "Modern Office Suite — Westlands",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Westlands",
  "estate": "Westlands",
  "price": 150000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Fiber Internet",
   "Elevator/Goods Lift",
   "Parking",
   "Reception Area",
   "Meeting Room",
   "AC/HVAC",
   "Backup Generator",
   "CCTV",
   "Fire Safety System",
   "Kitchen/Pantry"
  ],
  "nearbyLandmarks": [
   "Sarit Centre",
   "Delta Towers",
   "Westlands Roundabout"
  ],
  "description": "Premium Grade A office space in the heart of Westlands. Open plan layout, fiber-ready, with dedicated parking. Perfect for tech companies, consultancies, and startups.",
  "deposit": 300000,
  "size": "1,200 sqft",
  "commercialType": "office"
 },
 {
  "id": "14",
  "title": "Godown/Warehouse — Industrial Area",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Makadara",
  "estate": "Industrial Area",
  "price": 250000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Loading Bay",
   "Warehouse Space",
   "3-Phase Power",
   "Parking",
   "24hr Security Guard",
   "CCTV",
   "Fire Safety System",
   "Washrooms"
  ],
  "nearbyLandmarks": [
   "Enterprise Road",
   "Likoni Road",
   "ICD Embakasi"
  ],
  "description": "Spacious godown in Industrial Area with large loading bay, high ceiling, and 3-phase power. Suitable for storage, distribution, and light manufacturing.",
  "deposit": 500000,
  "size": "5,000 sqft",
  "commercialType": "godown"
 },
 {
  "id": "15",
  "title": "Retail Showroom — Karen",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Lang'ata",
  "estate": "Karen",
  "price": 200000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Street Frontage",
   "Parking",
   "AC/HVAC",
   "CCTV",
   "Signage Space",
   "Wheelchair Access",
   "Reception Area",
   "Fiber Internet"
  ],
  "nearbyLandmarks": [
   "The Hub Karen",
   "Karen Country Club",
   "Galleria"
  ],
  "description": "Elegant showroom space in Karen's prime commercial strip. High ceilings, excellent natural light, ample parking. Ideal for furniture, art, automotive, or luxury retail.",
  "deposit": 400000,
  "size": "2,500 sqft",
  "commercialType": "showroom"
 },
 {
  "id": "16",
  "title": "Container Shop — Gikomba Market",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Kamukunji",
  "estate": "Gikomba",
  "price": 8000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 0,
  "images": [
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg"
  ],
  "verified": false,
  "featured": false,
  "available": true,
  "amenities": [
   "Street Frontage",
   "24hr Security",
   "Loading Zone"
  ],
  "nearbyLandmarks": [
   "Gikomba Market",
   "Muthurwa Market"
  ],
  "description": "Affordable container shop in the bustling Gikomba market area. High foot traffic, ideal for retail or wholesale.",
  "deposit": 16000,
  "size": "120 sqft",
  "commercialType": "shop"
 },
 {
  "id": "17",
  "title": "Co-Working Office — Kilimani",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Kilimani",
  "price": 25000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "rooftop-terrace-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Fiber Internet",
   "AC/HVAC",
   "Elevator",
   "Parking",
   "Meeting Room",
   "Kitchen",
   "24hr Access",
   "Backup Power"
  ],
  "nearbyLandmarks": [
   "Yaya Centre",
   "Prestige Plaza",
   "Junction Mall"
  ],
  "description": "Fully serviced co-working desk or private office in modern Kilimani complex. Fiber internet, meeting rooms, and 24/7 access included.",
  "deposit": 25000,
  "size": "180 sqft",
  "commercialType": "office"
 },
 {
  "id": "18",
  "title": "Wholesale Godown — Athi River",
  "type": "commercial",
  "county": "Machakos",
  "subcounty": "Athi River",
  "estate": "EPZ Area",
  "price": 180000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Loading Bay",
   "3-Phase Power",
   "Perimeter Wall",
   "CCTV",
   "Night Watchman",
   "Truck Access",
   "Water Supply"
  ],
  "nearbyLandmarks": [
   "EPZ",
   "Mombasa Road",
   "Mlolongo"
  ],
  "description": "Large warehouse near EPZ with loading bays, truck access, and 24hr security. Suitable for distribution, manufacturing, or cold storage.",
  "deposit": 360000,
  "size": "8,000 sqft",
  "commercialType": "godown"
 },
 {
  "id": "19",
  "title": "Beauty Salon Space — Mombasa CBD",
  "type": "commercial",
  "county": "Mombasa",
  "subcounty": "Mvita",
  "estate": "Tudor",
  "price": 15000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Water Supply",
   "Street Frontage",
   "Signage Space",
   "Parking"
  ],
  "nearbyLandmarks": [
   "Mombasa CBD",
   "Fort Jesus",
   "Old Town"
  ],
  "description": "Ready-to-use salon space in Tudor with plumbing, mirrors, and street-facing signage. Walk-in traffic from busy Mombasa road.",
  "deposit": 30000,
  "size": "350 sqft",
  "commercialType": "shop"
 },
 {
  "id": "20",
  "title": "Open-Plan Office — Upperhill",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Starehe",
  "estate": "Upperhill",
  "price": 95000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Fiber Internet",
   "AC/HVAC",
   "Elevator",
   "Parking",
   "Generator",
   "Boardroom",
   "Reception",
   "Kitchen",
   "Wheelchair Access"
  ],
  "nearbyLandmarks": [
   "NHIF Building",
   "Kenyatta Hospital",
   "Upperhill Business Park"
  ],
  "description": "Grade A open-plan office in Upperhill tower. Panoramic views, dedicated parking, high-speed fiber, and premium finishes.",
  "deposit": 190000,
  "size": "1,800 sqft",
  "commercialType": "office"
 },
 {
  "id": "21",
  "title": "Auto Showroom — Ngong Road",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Ngong Road",
  "price": 350000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-pool-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Street Frontage",
   "Parking",
   "CCTV",
   "Generator",
   "Signage Space",
   "High Ceiling",
   "Roller Shutter"
  ],
  "nearbyLandmarks": [
   "Prestige Mall",
   "Ngong Racecourse",
   "Nairobi West"
  ],
  "description": "High-visibility showroom on Ngong Road. Double-height glass frontage, 10+ car display capacity, and excellent signage opportunities.",
  "deposit": 700000,
  "size": "4,200 sqft",
  "commercialType": "showroom"
 },
 {
  "id": "22",
  "title": "Medical Clinic Space — Hurlingham",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Langata",
  "estate": "Hurlingham",
  "price": 180000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 3,
  "images": [
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Fiber Internet",
   "Backup Generator",
   "Elevator",
   "Parking",
   "Wheelchair Access",
   "Water Supply",
   "AC/HVAC",
   "24hr Access"
  ],
  "nearbyLandmarks": [
   "Yaya Centre",
   "Nairobi Hospital"
  ],
  "description": "Ground floor medical suite ideal for a clinic, dental practice, or diagnostic lab. Plumbed for medical use with wheelchair access and ample parking.",
  "deposit": 360000,
  "size": "1,200 sqft",
  "commercialType": "clinic"
 },
 {
  "id": "23",
  "title": "Boutique Hotel Property — Diani",
  "type": "commercial",
  "county": "Kwale",
  "subcounty": "Msambweni",
  "estate": "Diani Beach",
  "price": 650000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 12,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Swimming Pool",
   "AC/HVAC",
   "Backup Generator",
   "Parking",
   "CCTV",
   "24hr Security Guard",
   "Kitchen",
   "Reception Area",
   "Water Supply"
  ],
  "nearbyLandmarks": [
   "Diani Beach",
   "Ukunda Airstrip"
  ],
  "description": "Fully operational boutique hotel with 12 rooms, restaurant area, swimming pool, and beachfront access. Turnkey hospitality business opportunity.",
  "deposit": 1300000,
  "size": "8,500 sqft",
  "commercialType": "hotel"
 },
 {
  "id": "24",
  "title": "Restaurant Space — Kilimani",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Kilimani",
  "price": 250000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Kitchen",
   "AC/HVAC",
   "Parking",
   "Street Frontage",
   "Signage Space",
   "Water Supply",
   "3-Phase Power",
   "Backup Generator"
  ],
  "nearbyLandmarks": [
   "Yaya Centre",
   "Prestige Plaza"
  ],
  "description": "Ready-to-use restaurant space with commercial kitchen, exhaust system, and outdoor seating area. High-traffic location near Yaya Centre.",
  "deposit": 500000,
  "size": "2,000 sqft",
  "commercialType": "restaurant"
 },
 {
  "id": "25",
  "title": "Beauty Salon — Eastleigh",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Kamukunji",
  "estate": "Eastleigh",
  "price": 35000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": false,
  "featured": false,
  "available": true,
  "amenities": [
   "Water Supply",
   "Signage Space",
   "Street Frontage",
   "CCTV",
   "Parking"
  ],
  "nearbyLandmarks": [
   "Eastleigh Mall",
   "Garissa Lodge"
  ],
  "description": "Compact salon space on a busy street with plumbing for wash basins. Ideal for hair salon, barbershop, or beauty parlour.",
  "deposit": 70000,
  "size": "300 sqft",
  "commercialType": "salon"
 },
 {
  "id": "26",
  "title": "Pharmacy Space — Mombasa CBD",
  "type": "commercial",
  "county": "Mombasa",
  "subcounty": "Mvita",
  "estate": "Mombasa CBD",
  "price": 55000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "AC/HVAC",
   "CCTV",
   "24hr Security Guard",
   "Street Frontage",
   "Signage Space",
   "Backup Generator"
  ],
  "nearbyLandmarks": [
   "Mombasa Hospital",
   "Fort Jesus"
  ],
  "description": "Street-level pharmacy space near Mombasa Hospital. Fitted with shelving and counter space. High foot traffic medical area.",
  "deposit": 110000,
  "size": "400 sqft",
  "commercialType": "pharmacy"
 },
 {
  "id": "27",
  "title": "Fitness Centre — Lavington",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Lavington",
  "price": 300000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 4,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Parking",
   "AC/HVAC",
   "3-Phase Power",
   "High Ceiling",
   "Water Supply",
   "Backup Generator",
   "24hr Access",
   "CCTV"
  ],
  "nearbyLandmarks": [
   "Lavington Mall",
   "Valley Arcade"
  ],
  "description": "Open-plan ground floor space perfect for a gym or fitness studio. High ceilings, reinforced floors, and ample natural light. Includes changing rooms.",
  "deposit": 600000,
  "size": "3,500 sqft",
  "commercialType": "gym"
 },
 {
  "id": "28",
  "title": "Supermarket Space — Thika Road Mall",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Kasarani",
  "estate": "Roysambu",
  "price": 450000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Loading Bay",
   "Parking",
   "3-Phase Power",
   "CCTV",
   "24hr Security Guard",
   "Roller Shutter",
   "Water Supply",
   "Backup Generator"
  ],
  "nearbyLandmarks": [
   "TRM",
   "USIU"
  ],
  "description": "Large retail floor space ideal for a supermarket or mini-mart. Ground floor with loading bay and cold room provision. High-density residential area.",
  "deposit": 900000,
  "size": "5,000 sqft",
  "commercialType": "supermarket"
 },
 {
  "id": "29",
  "title": "Bar & Lounge — Westlands",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Westlands",
  "estate": "Westlands",
  "price": 200000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 3,
  "images": [
   "rooftop-terrace-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "AC/HVAC",
   "CCTV",
   "Parking",
   "Signage Space",
   "24hr Security Guard",
   "Street Frontage",
   "Kitchen",
   "Perimeter Wall"
  ],
  "nearbyLandmarks": [
   "Sarit Centre",
   "The Mall Westlands"
  ],
  "description": "Entertainment space fitted for a bar, pub, or nightclub. Sound-insulated walls, bar counter installed, and outdoor patio area. Prime nightlife zone.",
  "deposit": 400000,
  "size": "1,800 sqft",
  "commercialType": "bar"
 },
 {
  "id": "30",
  "title": "Hardware Store — Ngong Road",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Langata",
  "estate": "Ngong Road",
  "price": 120000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "apartment-living-room-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": false,
  "featured": false,
  "available": true,
  "amenities": [
   "Loading Bay",
   "Truck Access",
   "Parking",
   "High Ceiling",
   "Roller Shutter",
   "3-Phase Power",
   "Perimeter Wall"
  ],
  "nearbyLandmarks": [
   "Ngong Racecourse",
   "The Hub Karen"
  ],
  "description": "Ground-level space with wide roller shutter entry, ideal for a hardware or building materials shop. Easy truck access for deliveries.",
  "deposit": 240000,
  "size": "2,200 sqft",
  "commercialType": "hardware"
 },
 {
  "id": "31",
  "title": "Auto Garage — Industrial Area",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Makadara",
  "estate": "Industrial Area",
  "price": 95000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-pool-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "3-Phase Power",
   "Truck Access",
   "High Ceiling",
   "Water Supply",
   "Roller Shutter",
   "Perimeter Wall",
   "Night Watchman"
  ],
  "nearbyLandmarks": [
   "Sameer Park",
   "Enterprise Road"
  ],
  "description": "Spacious garage with hydraulic pit provision, high ceilings, and 3-phase power. Ideal for auto repair, body work, or mechanical workshop.",
  "deposit": 190000,
  "size": "3,000 sqft",
  "commercialType": "garage"
 },
 {
  "id": "32",
  "title": "Co-Working Hub — Karen",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Langata",
  "estate": "Karen",
  "price": 45000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-pool-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Fiber Internet",
   "AC/HVAC",
   "Meeting Room",
   "Kitchen",
   "Parking",
   "Backup Generator",
   "24hr Access",
   "Reception Area"
  ],
  "nearbyLandmarks": [
   "The Hub Karen",
   "Karen Blixen Museum"
  ],
  "description": "Stylish co-working space with hot desks, private offices, and meeting rooms. Serene Karen setting with garden views and reliable fiber internet.",
  "deposit": 90000,
  "size": "1,500 sqft",
  "commercialType": "coworking"
 },
 {
  "id": "33",
  "title": "Church Hall for Worship & Events",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Embakasi West",
  "estate": "Umoja",
  "price": 80000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 2,
  "images": [
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Parking",
   "AC/HVAC",
   "Backup Generator",
   "Water Supply",
   "Night Watchman"
  ],
  "nearbyLandmarks": [
   "Umoja Inner Core",
   "Tuskys Umoja"
  ],
  "description": "Spacious church hall ideal for worship, seminars, and community events. High ceiling with good acoustics, parking for 40+ cars.",
  "deposit": 160000,
  "furnished": false,
  "petFriendly": false,
  "size": "3,500 sqft",
  "commercialType": "church"
 },
 {
  "id": "34",
  "title": "Petrol Station on Mombasa Road",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Makadara",
  "estate": "South B",
  "price": 450000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "apartment-pool-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-living-room-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Street Frontage",
   "24hr Access",
   "CCTV",
   "Perimeter Wall",
   "Water Supply",
   "Night Watchman"
  ],
  "nearbyLandmarks": [
   "Mombasa Road",
   "GM South B"
  ],
  "description": "Prime petrol station location on busy Mombasa Road with high traffic flow. Includes car wash bay and mini-mart space.",
  "deposit": 900000,
  "furnished": false,
  "petFriendly": false,
  "size": "5,000 sqft",
  "commercialType": "petrol_station"
 },
 {
  "id": "35",
  "title": "Nightclub & Lounge Space - Westlands",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Westlands",
  "estate": "Westlands",
  "price": 350000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 4,
  "images": [
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-pool-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "AC/HVAC",
   "CCTV",
   "Parking",
   "3-Phase Power",
   "High Ceiling",
   "24hr Access",
   "Signage Space"
  ],
  "nearbyLandmarks": [
   "Sarit Centre",
   "Westgate Mall"
  ],
  "description": "Ready-to-operate nightclub and lounge in the heart of Westlands nightlife district. Sound-proofed with VIP sections and DJ booth.",
  "deposit": 700000,
  "furnished": true,
  "petFriendly": false,
  "size": "4,200 sqft",
  "commercialType": "club"
 },
 {
  "id": "36",
  "title": "School Premises - Langata",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Langata",
  "estate": "Langata",
  "price": 280000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 6,
  "images": [
   "rooftop-terrace-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg",
   "apartment-living-room-hd.jpg"
  ],
  "verified": true,
  "featured": false,
  "available": true,
  "amenities": [
   "Parking",
   "Water Supply",
   "Perimeter Wall",
   "Playground",
   "Backup Generator",
   "Water Tank",
   "CCTV"
  ],
  "nearbyLandmarks": [
   "Langata Road",
   "Nairobi National Park"
  ],
  "description": "Established school premises with 12 classrooms, admin block, playground, and kitchen. Ideal for primary or academy setup.",
  "deposit": 560000,
  "furnished": true,
  "petFriendly": false,
  "size": "8,000 sqft",
  "commercialType": "school"
 },
 {
  "id": "37",
  "title": "Creative Studio Space - Lavington",
  "type": "commercial",
  "county": "Nairobi",
  "subcounty": "Dagoretti North",
  "estate": "Lavington",
  "price": 65000,
  "priceUnit": "/mo",
  "bedrooms": 0,
  "bathrooms": 1,
  "images": [
   "apartment-living-room-hd.jpg",
   "rooftop-terrace-hd.jpg",
   "apartment-pool-hd.jpg",
   "furnished-studio-hd.jpg"
  ],
  "verified": true,
  "featured": true,
  "available": true,
  "amenities": [
   "Fiber Internet",
   "AC/HVAC",
   "High Ceiling",
   "24hr Access",
   "Parking",
   "Kitchen"
  ],
  "nearbyLandmarks": [
   "Lavington Mall",
   "Valley Arcade"
  ],
  "description": "Bright, open-plan creative studio perfect for photography, art, podcasting, or content creation. Natural light with industrial finishes.",
  "deposit": 130000,
  "furnished": true,
  "petFriendly": false,
  "size": "900 sqft",
  "commercialType": "studio"
 }
];
