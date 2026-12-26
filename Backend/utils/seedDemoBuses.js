const bcrypt = require('bcryptjs');
const Bus = require('../models/Bus');
const User = require('../models/User');

const DEMO_BUS_TEMPLATES = [
  {
    busNumber: 'GW-DEMO-KOL-DIG-01',
    busName: 'GlideWay Royal Volvo',
    source: 'Kolkata',
    destination: 'Digha',
    dayOffset: 1,
    depHour: 7,
    durationHours: 4.5,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 550,
    haltingTime: '15 mins at Kolaghat',
    boardingPoints: ['Esplanade', 'Santragachi', 'Kolaghat', 'Contai'],
  },
  {
    busNumber: 'GW-DEMO-KOL-DIG-02',
    busName: 'Bengal Express AC',
    source: 'Kolkata',
    destination: 'Digha',
    dayOffset: 2,
    depHour: 18,
    durationHours: 4.5,
    busType: 'AC',
    totalSeats: 54,
    fare: 450,
    haltingTime: '15 mins at Nandakumar',
    boardingPoints: ['Karunamoyee', 'Esplanade', 'Kolaghat'],
  },
  {
    busNumber: 'GW-DEMO-KOL-SIL-01',
    busName: 'Himalayan Night Sleeper',
    source: 'Kolkata',
    destination: 'Siliguri',
    dayOffset: 1,
    depHour: 20,
    durationHours: 11,
    busType: 'Sleeper',
    totalSeats: 45,
    fare: 1200,
    haltingTime: '30 mins at Malda',
    boardingPoints: ['Esplanade', 'Airport Gate 1', 'Barasat', 'Krishnanagar'],
  },
  {
    busNumber: 'GW-DEMO-DEL-JAI-01',
    busName: 'Pink City Primo Express',
    source: 'Delhi',
    destination: 'Jaipur',
    dayOffset: 1,
    depHour: 8,
    durationHours: 5.5,
    busType: 'Primo',
    totalSeats: 45,
    fare: 699,
    haltingTime: '20 mins at Neemrana',
    boardingPoints: ['Kashmere Gate ISBT', 'Dhaula Kuan', 'IFFCO Chowk Gurugram'],
  },
  {
    busNumber: 'GW-DEMO-DEL-JAI-02',
    busName: 'Rajputana AC Cruiser',
    source: 'Delhi',
    destination: 'Jaipur',
    dayOffset: 2,
    depHour: 19,
    durationHours: 5.5,
    busType: 'AC',
    totalSeats: 54,
    fare: 599,
    haltingTime: '20 mins at Behror',
    boardingPoints: ['Majnu Ka Tilla', 'Dhaula Kuan', 'Rajiv Chowk'],
  },
  {
    busNumber: 'GW-DEMO-DEL-MAN-01',
    busName: 'Snowline Himalayan Volvo',
    source: 'Delhi',
    destination: 'Manali',
    dayOffset: 1,
    depHour: 21,
    durationHours: 12,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 1450,
    haltingTime: '30 mins at Chandigarh',
    boardingPoints: ['Majnu Ka Tilla', 'Kashmere Gate ISBT', 'Karnal Bypass'],
  },
  {
    busNumber: 'GW-DEMO-MUM-PUN-01',
    busName: 'Deccan Express AC',
    source: 'Mumbai',
    destination: 'Pune',
    dayOffset: 1,
    depHour: 9,
    durationHours: 3.5,
    busType: 'AC',
    totalSeats: 45,
    fare: 480,
    haltingTime: '10 mins at Lonavala',
    boardingPoints: ['Dadar TT', 'Sion', 'Vashi', 'Panvel'],
  },
  {
    busNumber: 'GW-DEMO-MUM-PUN-02',
    busName: 'Sahyadri Seater',
    source: 'Mumbai',
    destination: 'Pune',
    dayOffset: 2,
    depHour: 17,
    durationHours: 4,
    busType: 'Non-AC Seater',
    totalSeats: 54,
    fare: 320,
    haltingTime: '15 mins at Khalapur',
    boardingPoints: ['Borivali', 'Andheri', 'Dadar TT', 'Vashi'],
  },
  {
    busNumber: 'GW-DEMO-BLR-CHE-01',
    busName: 'Southern Star Volvo',
    source: 'Bangalore',
    destination: 'Chennai',
    dayOffset: 1,
    depHour: 22,
    durationHours: 6.5,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 850,
    haltingTime: '20 mins at Vellore',
    boardingPoints: ['Majestic', 'Silk Board', 'Electronic City'],
  },
  {
    busNumber: 'GW-DEMO-BLR-HYD-01',
    busName: 'Deccan Queen Sleeper',
    source: 'Bangalore',
    destination: 'Hyderabad',
    dayOffset: 1,
    depHour: 21,
    durationHours: 9,
    busType: 'Sleeper',
    totalSeats: 45,
    fare: 1100,
    haltingTime: '25 mins at Anantapur',
    boardingPoints: ['Majestic', 'Hebbal', 'Yelahanka'],
  },
  {
    busNumber: 'GW-DEMO-BBI-PUR-01',
    busName: 'Kalinga Coastal Express',
    source: 'Bhubaneswar',
    destination: 'Puri',
    dayOffset: 1,
    depHour: 10,
    durationHours: 2,
    busType: 'Non-AC Seater',
    totalSeats: 54,
    fare: 180,
    haltingTime: '5 mins at Pipili',
    boardingPoints: ['Baramunda ISBT', 'Kalpana Square', 'Pipili'],
  },
  {
    busNumber: 'GW-DEMO-KOLG-CUT-01',
    busName: 'East Coast AC Express',
    source: 'Kolaghat',
    destination: 'Cuttack',
    dayOffset: 1,
    depHour: 18,
    durationHours: 6.5,
    busType: 'AC',
    totalSeats: 54,
    fare: 600,
    haltingTime: '20 mins at Balasore',
    boardingPoints: ['Kolaghat', 'Kharagpur', 'Contai', 'Balasore'],
  },
  {
    busNumber: 'GW-DEMO-DIG-KOL-01',
    busName: 'Bay Breeze Volvo',
    source: 'Digha',
    destination: 'Kolkata',
    dayOffset: 1,
    depHour: 14,
    durationHours: 4.5,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 550,
    haltingTime: '15 mins at Kolaghat',
    boardingPoints: ['Old Digha', 'New Digha', 'Contai', 'Kolaghat'],
  },
  {
    busNumber: 'GW-DEMO-JAI-DEL-01',
    busName: 'Amer Royal Primo',
    source: 'Jaipur',
    destination: 'Delhi',
    dayOffset: 1,
    depHour: 15,
    durationHours: 5.5,
    busType: 'Primo',
    totalSeats: 45,
    fare: 699,
    haltingTime: '20 mins at Neemrana',
    boardingPoints: ['Sindhi Camp', 'Narayan Singh Circle', 'Shahpura'],
  },
  {
    busNumber: 'GW-DEMO-PUN-MUM-01',
    busName: 'Expressway Shivneri AC',
    source: 'Pune',
    destination: 'Mumbai',
    dayOffset: 1,
    depHour: 16,
    durationHours: 3.5,
    busType: 'AC',
    totalSeats: 45,
    fare: 480,
    haltingTime: '10 mins at Lonavala',
    boardingPoints: ['Swargate', 'Shivajinagar', 'Wakad', 'Hinjewadi'],
  },
  {
    busNumber: 'GW-DEMO-MUM-GOA-01',
    busName: 'Konkan Coast Sleeper',
    source: 'Mumbai',
    destination: 'Goa',
    dayOffset: 1,
    depHour: 20,
    durationHours: 12,
    busType: 'Sleeper',
    totalSeats: 45,
    fare: 1350,
    haltingTime: '30 mins at Chiplun',
    boardingPoints: ['Borivali', 'Andheri', 'Dadar TT', 'Panvel'],
  },
  {
    busNumber: 'GW-DEMO-GOA-MUM-01',
    busName: 'Mandovi Night Volvo',
    source: 'Goa',
    destination: 'Mumbai',
    dayOffset: 2,
    depHour: 19,
    durationHours: 12,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 1400,
    haltingTime: '30 mins at Kolhapur',
    boardingPoints: ['Panjim', 'Mapusa', 'Margao'],
  },
  {
    busNumber: 'GW-DEMO-DEL-AGR-01',
    busName: 'Taj Yamuna Express',
    source: 'Delhi',
    destination: 'Agra',
    dayOffset: 1,
    depHour: 7,
    durationHours: 3.5,
    busType: 'AC',
    totalSeats: 54,
    fare: 420,
    haltingTime: '10 mins at Jewar',
    boardingPoints: ['Kashmere Gate ISBT', 'Akshardham', 'Noida Sector 37'],
  },
  {
    busNumber: 'GW-DEMO-DEL-CHD-01',
    busName: 'Shivalik Primo Volvo',
    source: 'Delhi',
    destination: 'Chandigarh',
    dayOffset: 1,
    depHour: 8,
    durationHours: 4.5,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 650,
    haltingTime: '15 mins at Karnal',
    boardingPoints: ['Kashmere Gate ISBT', 'Majnu Ka Tilla', 'Karnal Bypass'],
  },
  {
    busNumber: 'GW-DEMO-CHE-BLR-01',
    busName: 'Coromandel AC Sleeper',
    source: 'Chennai',
    destination: 'Bangalore',
    dayOffset: 1,
    depHour: 22,
    durationHours: 6.5,
    busType: 'Sleeper',
    totalSeats: 45,
    fare: 880,
    haltingTime: '20 mins at Vellore',
    boardingPoints: ['Koyambedu', 'Guindy', 'Sriperumbudur'],
  },
  {
    busNumber: 'GW-DEMO-HYD-BLR-01',
    busName: 'Nizam Express Volvo',
    source: 'Hyderabad',
    destination: 'Bangalore',
    dayOffset: 1,
    depHour: 21,
    durationHours: 9,
    busType: 'Volvo',
    totalSeats: 45,
    fare: 1150,
    haltingTime: '25 mins at Kurnool',
    boardingPoints: ['Gachibowli', 'Ameerpet', 'LB Nagar'],
  },
  {
    busNumber: 'GW-DEMO-AMD-UDR-01',
    busName: 'Mewar Heritage AC',
    source: 'Ahmedabad',
    destination: 'Udaipur',
    dayOffset: 1,
    depHour: 7,
    durationHours: 5,
    busType: 'AC',
    totalSeats: 54,
    fare: 520,
    haltingTime: '15 mins at Himmatnagar',
    boardingPoints: ['Paldi', 'Geeta Mandir', 'Naroda'],
  },
];

const buildScheduleDates = (dayOffset, depHour, durationHours) => {
  const now = new Date();
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset, 0, 0, 0, 0));
  const departureTime = new Date(base.getTime() + depHour * 60 * 60 * 1000);
  const destinationTime = new Date(departureTime.getTime() + durationHours * 60 * 60 * 1000);
  return { date: base, departureTime, destinationTime };
};

/**
 * Idempotently seeds/refreshes demo buses across famous routes so users always
 * find active schedules when searching.
 */
const seedDemoBuses = async () => {
  try {
    let demoDriver = await User.findOne({ email: 'driver.demo@glideway.in' });
    if (!demoDriver) {
      const hashedPassword = await bcrypt.hash('DemoDriver@123', 10);
      demoDriver = await User.create({
        name: 'GlideWay Demo Driver',
        email: 'driver.demo@glideway.in',
        password: hashedPassword,
        phone: '9000000001',
        licenseId: 'GW-DEMO-DL-01',
        role: 'driver',
      });
    }

    const now = new Date();

    for (const tpl of DEMO_BUS_TEMPLATES) {
      const existing = await Bus.findOne({ busNumber: tpl.busNumber });
      const { date, departureTime, destinationTime } = buildScheduleDates(
        tpl.dayOffset,
        tpl.depHour,
        tpl.durationHours
      );

      if (!existing) {
        await Bus.create({
          driverId: demoDriver._id,
          busName: tpl.busName,
          busNumber: tpl.busNumber,
          source: tpl.source,
          destination: tpl.destination,
          date,
          departureTime,
          destinationTime,
          arrivalTime: destinationTime,
          busType: tpl.busType,
          totalSeats: tpl.totalSeats,
          fare: tpl.fare,
          haltingTime: tpl.haltingTime,
          boardingPoints: tpl.boardingPoints,
          isTrackingEnabled: false,
        });
      } else if (new Date(existing.departureTime) <= now) {
        // Refresh expired demo schedule to an upcoming date
        existing.date = date;
        existing.departureTime = departureTime;
        existing.destinationTime = destinationTime;
        existing.arrivalTime = destinationTime;
        await existing.save();
      }
    }

    console.log(`Demo buses verified/seeded (${DEMO_BUS_TEMPLATES.length} routes ready)`);
  } catch (err) {
    console.error('Demo bus seeding failed:', err.message);
  }
};

module.exports = { seedDemoBuses, DEMO_BUS_TEMPLATES };
