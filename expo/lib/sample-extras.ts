// Generated from the website's sample set: map positions, compare facts, provider reviews and portfolios.
export interface ServiceReview { author: string; rating: number; text: string; date: string }
export interface PortfolioProject { title: string; photos: string[]; beforeAfter?: { before: string; after: string } }
export interface HomeExtra { lat?: number; lng?: number; floor?: string; landlordResponseTime?: string; moveInDate?: string }
export interface ServiceExtra { lat?: number; lng?: number; jobCapacity?: number; recentReviews?: ServiceReview[]; portfolio?: PortfolioProject[] }

export const homeExtras: Record<string, HomeExtra> = {
 "1": {
  "lat": -1.2864,
  "lng": 36.7834,
  "floor": "12th Floor",
  "landlordResponseTime": "< 1 hour",
  "moveInDate": "Immediate"
 },
 "2": {
  "lat": -1.2637,
  "lng": 36.8033,
  "floor": "5th Floor",
  "landlordResponseTime": "< 30 mins",
  "moveInDate": "1st May 2026"
 },
 "3": {
  "lat": -1.265,
  "lng": 36.81,
  "landlordResponseTime": "Instant"
 },
 "4": {
  "lat": -1.2921,
  "lng": 36.781,
  "landlordResponseTime": "< 15 mins"
 },
 "5": {
  "lat": -1.31,
  "lng": 36.835,
  "floor": "3rd Floor",
  "landlordResponseTime": "< 3 hours",
  "moveInDate": "Immediate"
 },
 "6": {
  "lat": -1.3184,
  "lng": 36.7122,
  "floor": "Ground Floor",
  "landlordResponseTime": "< 1 hour",
  "moveInDate": "1st June 2026"
 },
 "7": {
  "lat": -4.0435,
  "lng": 39.7231,
  "landlordResponseTime": "< 30 mins"
 },
 "8": {
  "lat": -1.219,
  "lng": 36.8574,
  "floor": "2nd Floor",
  "landlordResponseTime": "< 4 hours",
  "moveInDate": "Immediate"
 },
 "9": {
  "lat": -1.229,
  "lng": 36.804,
  "floor": "8th Floor",
  "landlordResponseTime": "< 30 mins",
  "moveInDate": "Immediate"
 },
 "10": {
  "lat": -1.2965,
  "lng": 36.8175,
  "floor": "15th Floor",
  "landlordResponseTime": "< 15 mins",
  "moveInDate": "Immediate"
 },
 "11": {
  "lat": -4.3477,
  "lng": 39.5882,
  "landlordResponseTime": "Instant"
 },
 "12": {
  "lat": -1.2833,
  "lng": 36.8219,
  "landlordResponseTime": "< 1 hour"
 },
 "13": {
  "lat": -1.2637,
  "lng": 36.8033,
  "landlordResponseTime": "< 30 mins"
 },
 "14": {
  "lat": -1.31,
  "lng": 36.85,
  "landlordResponseTime": "< 3 hours"
 },
 "15": {
  "lat": -1.3184,
  "lng": 36.7122,
  "landlordResponseTime": "< 1 hour"
 },
 "16": {
  "lat": -1.285,
  "lng": 36.84,
  "landlordResponseTime": "< 3 hours"
 },
 "17": {
  "lat": -1.292,
  "lng": 36.783,
  "landlordResponseTime": "< 30 mins"
 },
 "18": {
  "lat": -1.458,
  "lng": 36.982,
  "landlordResponseTime": "< 1 hour"
 },
 "19": {
  "lat": -4.0435,
  "lng": 39.6682,
  "landlordResponseTime": "< 1 hour"
 },
 "20": {
  "lat": -1.299,
  "lng": 36.817,
  "landlordResponseTime": "< 30 mins"
 },
 "21": {
  "lat": -1.305,
  "lng": 36.775,
  "landlordResponseTime": "< 1 hour"
 },
 "22": {
  "lat": -1.295,
  "lng": 36.787,
  "landlordResponseTime": "< 1 hour"
 },
 "23": {
  "lat": -4.3167,
  "lng": 39.5833,
  "landlordResponseTime": "< 1 hour"
 },
 "24": {
  "lat": -1.29,
  "lng": 36.783,
  "landlordResponseTime": "< 3 hours"
 },
 "25": {
  "lat": -1.272,
  "lng": 36.85,
  "landlordResponseTime": "< 4 hours"
 },
 "26": {
  "lat": -4.0435,
  "lng": 39.6682,
  "landlordResponseTime": "< 1 hour"
 },
 "27": {
  "lat": -1.283,
  "lng": 36.771,
  "landlordResponseTime": "< 1 hour"
 },
 "28": {
  "lat": -1.219,
  "lng": 36.887,
  "landlordResponseTime": "< 1 hour"
 },
 "29": {
  "lat": -1.2635,
  "lng": 36.805,
  "landlordResponseTime": "< 1 hour"
 },
 "30": {
  "lat": -1.31,
  "lng": 36.762,
  "landlordResponseTime": "< 6 hours"
 },
 "31": {
  "lat": -1.305,
  "lng": 36.85,
  "landlordResponseTime": "< 3 hours"
 },
 "32": {
  "lat": -1.318,
  "lng": 36.71,
  "landlordResponseTime": "< 30 mins"
 },
 "33": {
  "lat": -1.275,
  "lng": 36.89,
  "landlordResponseTime": "< 3 hours"
 },
 "34": {
  "lat": -1.31,
  "lng": 36.835,
  "landlordResponseTime": "< 1 hour"
 },
 "35": {
  "lat": -1.265,
  "lng": 36.805,
  "landlordResponseTime": "< 3 hours"
 },
 "36": {
  "lat": -1.355,
  "lng": 36.745,
  "landlordResponseTime": "< 1 hour"
 },
 "37": {
  "lat": -1.278,
  "lng": 36.775,
  "landlordResponseTime": "< 1 hour"
 }
};

export const serviceExtras: Record<string, ServiceExtra> = {
 "s1": {
  "lat": -1.278,
  "lng": 36.815,
  "recentReviews": [
   {
    "author": "Anne M.",
    "rating": 5,
    "text": "Moved my 3BR in under 4 hours. Very careful with fragile items!",
    "date": "2 days ago"
   },
   {
    "author": "Brian K.",
    "rating": 4,
    "text": "Good team, showed up on time. Minor scratch on one table.",
    "date": "1 week ago"
   }
  ],
  "portfolio": [
   {
    "title": "Full House Move",
    "photos": [
     "/__l5e/assets-v1/b992bcc1-4ea9-4532-8dd6-6c2398fdc044/portfolio-1600585154340-be6161a56a0c.jpg",
     "/__l5e/assets-v1/40e82c77-83f4-4f18-b36b-a35c875b03f4/portfolio-1600596542815-ffad4c1539a9.jpg",
     "/__l5e/assets-v1/2059e144-0736-4c56-aa50-be8a7b1acb0b/portfolio-1600607687939-ce8a6c25118c.jpg"
    ]
   },
   {
    "title": "Office Relocation",
    "photos": [
     "apartment-living-room-hd.jpg"
    ]
   }
  ]
 },
 "s2": {
  "lat": -1.29,
  "lng": 36.79,
  "recentReviews": [
   {
    "author": "Lucy W.",
    "rating": 5,
    "text": "My apartment has never been this clean! Amazing deep clean.",
    "date": "3 days ago"
   },
   {
    "author": "James O.",
    "rating": 4,
    "text": "Good service, forgot to clean behind the fridge though.",
    "date": "5 days ago"
   }
  ]
 },
 "s3": {
  "lat": -1.27,
  "lng": 36.82,
  "recentReviews": [
   {
    "author": "David N.",
    "rating": 5,
    "text": "Fixed a tricky wiring issue in 30 mins. Very knowledgeable!",
    "date": "1 day ago"
   },
   {
    "author": "Grace K.",
    "rating": 5,
    "text": "Installed my cooker connection perfectly. Fair pricing.",
    "date": "4 days ago"
   }
  ],
  "portfolio": [
   {
    "title": "Office Wiring",
    "photos": [
     "/__l5e/assets-v1/f2350165-4379-402c-afcd-31608d91f73c/portfolio-1621905252507-b35492cc74b4.jpg",
     "furnished-studio-hd.jpg"
    ],
    "beforeAfter": {
     "before": "/__l5e/assets-v1/f2350165-4379-402c-afcd-31608d91f73c/portfolio-1621905252507-b35492cc74b4.jpg",
     "after": "furnished-studio-hd.jpg"
    }
   }
  ]
 },
 "s4": {
  "lat": -1.305,
  "lng": 36.83,
  "recentReviews": [
   {
    "author": "Peter M.",
    "rating": 5,
    "text": "Came within 30 mins for an emergency leak. Lifesaver!",
    "date": "2 days ago"
   },
   {
    "author": "Sarah J.",
    "rating": 4,
    "text": "Fixed the kitchen sink. Could have cleaned up a bit more after.",
    "date": "1 week ago"
   }
  ]
 },
 "s5": {
  "lat": -1.26,
  "lng": 36.805,
  "recentReviews": [
   {
    "author": "Mike T.",
    "rating": 5,
    "text": "Fast fiber setup, explained everything clearly. Great speeds!",
    "date": "3 days ago"
   }
  ]
 },
 "s6": {
  "lat": -1.295,
  "lng": 36.78,
  "recentReviews": [
   {
    "author": "Tom W.",
    "rating": 5,
    "text": "Installed 4 CCTV cameras with phone access. Very professional!",
    "date": "1 week ago"
   }
  ]
 },
 "s7": {
  "lat": -1.285,
  "lng": 36.795,
  "recentReviews": [
   {
    "author": "Carol A.",
    "rating": 5,
    "text": "Beautiful finish on my living room. Color matching was perfect!",
    "date": "4 days ago"
   },
   {
    "author": "Ken R.",
    "rating": 4,
    "text": "Good painters, took a bit longer than estimated but quality work.",
    "date": "2 weeks ago"
   }
  ],
  "portfolio": [
   {
    "title": "Living Room Repaint",
    "photos": [
     "/__l5e/assets-v1/a9abd72a-a1a6-4799-9c72-55039a728d35/portfolio-1556909114-f6e7ad7d3136.jpg",
     "/__l5e/assets-v1/c9cf79d6-832b-4925-85ff-a92a19874c87/portfolio-1484154218962-a197022b5858.jpg"
    ],
    "beforeAfter": {
     "before": "/__l5e/assets-v1/a9abd72a-a1a6-4799-9c72-55039a728d35/portfolio-1556909114-f6e7ad7d3136.jpg",
     "after": "/__l5e/assets-v1/c9cf79d6-832b-4925-85ff-a92a19874c87/portfolio-1484154218962-a197022b5858.jpg"
    }
   },
   {
    "title": "Exterior Painting",
    "photos": [
     "/__l5e/assets-v1/fdc00f23-666c-4f4c-b0c7-4beeffb8f350/portfolio-1556909172-54557c7e4fb7.jpg"
    ]
   }
  ]
 },
 "s8": {
  "lat": -1.298,
  "lng": 36.81,
  "recentReviews": [
   {
    "author": "Alice N.",
    "rating": 5,
    "text": "No more cockroaches! They were thorough and explained the process.",
    "date": "3 days ago"
   },
   {
    "author": "John P.",
    "rating": 4,
    "text": "Effective treatment. The smell cleared after a day.",
    "date": "1 week ago"
   }
  ]
 },
 "s9": {
  "lat": -1.275,
  "lng": 36.825,
  "recentReviews": [
   {
    "author": "Faith M.",
    "rating": 5,
    "text": "Built custom kitchen cabinets. Exceeded expectations!",
    "date": "5 days ago"
   },
   {
    "author": "Dennis O.",
    "rating": 5,
    "text": "Repaired my wardrobe doors. Very skilled and affordable.",
    "date": "1 week ago"
   }
  ]
 },
 "s10": {
  "lat": -1.3,
  "lng": 36.785,
  "recentReviews": [
   {
    "author": "Rose K.",
    "rating": 4,
    "text": "Nice garden cleanup. Will book again for monthly maintenance.",
    "date": "6 days ago"
   }
  ]
 },
 "s11": {
  "lat": -1.268,
  "lng": 36.818,
  "recentReviews": [
   {
    "author": "Edwin L.",
    "rating": 5,
    "text": "AC is blowing cold again! Quick diagnosis and repair.",
    "date": "2 days ago"
   },
   {
    "author": "Mercy W.",
    "rating": 5,
    "text": "Installed a split unit in my bedroom. Clean work!",
    "date": "1 week ago"
   }
  ]
 },
 "s12": {
  "lat": -1.292,
  "lng": 36.802,
  "recentReviews": [
   {
    "author": "Simon M.",
    "rating": 5,
    "text": "Locked out at midnight, came in 15 mins! Lifesaver.",
    "date": "3 days ago"
   }
  ]
 },
 "s13": {
  "lat": -1.31,
  "lng": 36.83,
  "recentReviews": [
   {
    "author": "Paul N.",
    "rating": 4,
    "text": "Strong window grills. Took measurements accurately.",
    "date": "1 week ago"
   }
  ]
 },
 "s14": {
  "lat": -1.28,
  "lng": 36.79,
  "recentReviews": [
   {
    "author": "Janet K.",
    "rating": 5,
    "text": "Tiled my entire bathroom beautifully. Very neat work.",
    "date": "4 days ago"
   },
   {
    "author": "George O.",
    "rating": 4,
    "text": "Good plastering job on my wall repairs. Reasonable price.",
    "date": "2 weeks ago"
   }
  ]
 },
 "s15": {
  "lat": -1.289,
  "lng": 36.786,
  "recentReviews": [
   {
    "author": "Wanjiru K.",
    "rating": 5,
    "text": "Gas came in 25 minutes on a Sunday. Rider even fixed the regulator.",
    "date": "1 day ago"
   },
   {
    "author": "Otieno B.",
    "rating": 5,
    "text": "Water bottles always clean and sealed. Reliable every week.",
    "date": "5 days ago"
   }
  ]
 },
 "s16": {
  "lat": -1.219,
  "lng": 36.889,
  "recentReviews": [
   {
    "author": "Kevin M.",
    "rating": 5,
    "text": "Saved me during the water rationing. Tank refilled same evening.",
    "date": "3 days ago"
   }
  ]
 },
 "s17": {
  "lat": -1.265,
  "lng": 36.803,
  "recentReviews": [
   {
    "author": "Achieng O.",
    "rating": 5,
    "text": "Pilau and kachumbari tasted like home. Arrived hot!",
    "date": "2 days ago"
   },
   {
    "author": "Sam N.",
    "rating": 4,
    "text": "Groceries were fresh, one item swapped but they called first.",
    "date": "1 week ago"
   }
  ]
 },
 "s18": {
  "lat": -1.284,
  "lng": 36.823,
  "recentReviews": [
   {
    "author": "Linda W.",
    "rating": 5,
    "text": "Picked my keys from the caretaker and delivered to my office. Quick!",
    "date": "4 days ago"
   }
  ]
 },
 "s19": {
  "lat": -1.313,
  "lng": 36.835,
  "recentReviews": [
   {
    "author": "Peter G.",
    "rating": 4,
    "text": "Always on schedule. They give sorting bags for free.",
    "date": "1 week ago"
   }
  ]
 }
};
