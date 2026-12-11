import { Dataset } from '@/types';
import { profileDataset } from './dataProfiler';

const SALES_ROWS = [
  { OrderID: 'ORD-1001', Date: '2026-01-15', Region: 'North America', Country: 'United States', City: 'New York', Lat: 40.7128, Lon: -74.006, Category: 'Enterprise SaaS', Product: 'Cloud Suite Pro', Channel: 'Direct', Quantity: 14, Price: 1200, Revenue: 16800, Cost: 5400, Profit: 11400, Target: 15000 },
  { OrderID: 'ORD-1002', Date: '2026-01-22', Region: 'Europe', Country: 'United Kingdom', City: 'London', Lat: 51.5074, Lon: -0.1278, Category: 'Analytics', Product: 'BI Engine', Channel: 'Partner', Quantity: 9, Price: 1500, Revenue: 13500, Cost: 4800, Profit: 8700, Target: 12000 },
  { OrderID: 'ORD-1003', Date: '2026-02-04', Region: 'Asia Pacific', Country: 'India', City: 'Bengaluru', Lat: 12.9716, Lon: 77.5946, Category: 'AI Tools', Product: 'Neural Studio', Channel: 'Direct', Quantity: 22, Price: 950, Revenue: 20900, Cost: 6100, Profit: 14800, Target: 18000 },
  { OrderID: 'ORD-1004', Date: '2026-02-18', Region: 'Europe', Country: 'Germany', City: 'Berlin', Lat: 52.52, Lon: 13.405, Category: 'Security', Product: 'ZeroTrust Vault', Channel: 'Enterprise', Quantity: 11, Price: 1800, Revenue: 19800, Cost: 7200, Profit: 12600, Target: 19000 },
  { OrderID: 'ORD-1005', Date: '2026-03-08', Region: 'North America', Country: 'Canada', City: 'Toronto', Lat: 43.6532, Lon: -79.3832, Category: 'Enterprise SaaS', Product: 'Cloud Suite Pro', Channel: 'Partner', Quantity: 8, Price: 1200, Revenue: 9600, Cost: 3200, Profit: 6400, Target: 10000 },
  { OrderID: 'ORD-1006', Date: '2026-03-21', Region: 'Asia Pacific', Country: 'Japan', City: 'Tokyo', Lat: 35.6762, Lon: 139.6503, Category: 'Analytics', Product: 'BI Engine', Channel: 'Enterprise', Quantity: 16, Price: 1500, Revenue: 24000, Cost: 8400, Profit: 15600, Target: 22000 },
  { OrderID: 'ORD-1007', Date: '2026-04-03', Region: 'South America', Country: 'Brazil', City: 'Sao Paulo', Lat: -23.5505, Lon: -46.6333, Category: 'AI Tools', Product: 'Neural Studio', Channel: 'Online', Quantity: 13, Price: 950, Revenue: 12350, Cost: 4100, Profit: 8250, Target: 11000 },
  { OrderID: 'ORD-1008', Date: '2026-04-19', Region: 'Europe', Country: 'France', City: 'Paris', Lat: 48.8566, Lon: 2.3522, Category: 'Security', Product: 'ZeroTrust Vault', Channel: 'Direct', Quantity: 10, Price: 1800, Revenue: 18000, Cost: 6400, Profit: 11600, Target: 16000 },
  { OrderID: 'ORD-1009', Date: '2026-05-11', Region: 'Asia Pacific', Country: 'Australia', City: 'Sydney', Lat: -33.8688, Lon: 151.2093, Category: 'Enterprise SaaS', Product: 'Cloud Suite Pro', Channel: 'Direct', Quantity: 15, Price: 1200, Revenue: 18000, Cost: 5900, Profit: 12100, Target: 17000 },
  { OrderID: 'ORD-1010', Date: '2026-05-25', Region: 'North America', Country: 'United States', City: 'San Francisco', Lat: 37.7749, Lon: -122.4194, Category: 'AI Tools', Product: 'Neural Studio', Channel: 'Enterprise', Quantity: 28, Price: 950, Revenue: 26600, Cost: 8200, Profit: 18400, Target: 24000 },
  { OrderID: 'ORD-1011', Date: '2026-06-09', Region: 'Middle East', Country: 'United Arab Emirates', City: 'Dubai', Lat: 25.2048, Lon: 55.2708, Category: 'Security', Product: 'ZeroTrust Vault', Channel: 'Enterprise', Quantity: 18, Price: 1800, Revenue: 32400, Cost: 10900, Profit: 21500, Target: 28000 },
  { OrderID: 'ORD-1012', Date: '2026-06-24', Region: 'Asia Pacific', Country: 'Singapore', City: 'Singapore', Lat: 1.3521, Lon: 103.8198, Category: 'Analytics', Product: 'BI Engine', Channel: 'Partner', Quantity: 14, Price: 1500, Revenue: 21000, Cost: 7100, Profit: 13900, Target: 19500 },
  { OrderID: 'ORD-1013', Date: '2026-07-07', Region: 'Europe', Country: 'Netherlands', City: 'Amsterdam', Lat: 52.3676, Lon: 4.9041, Category: 'Enterprise SaaS', Product: 'Cloud Suite Pro', Channel: 'Online', Quantity: 12, Price: 1200, Revenue: 14400, Cost: 4700, Profit: 9700, Target: 13500 },
  { OrderID: 'ORD-1014', Date: '2026-07-22', Region: 'North America', Country: 'Mexico', City: 'Mexico City', Lat: 19.4326, Lon: -99.1332, Category: 'Analytics', Product: 'BI Engine', Channel: 'Partner', Quantity: 10, Price: 1500, Revenue: 15000, Cost: 5200, Profit: 9800, Target: 14000 },
  { OrderID: 'ORD-1015', Date: '2026-08-14', Region: 'Asia Pacific', Country: 'India', City: 'Mumbai', Lat: 19.076, Lon: 72.8777, Category: 'Enterprise SaaS', Product: 'Cloud Suite Pro', Channel: 'Direct', Quantity: 25, Price: 1200, Revenue: 30000, Cost: 9400, Profit: 20600, Target: 25000 },
  { OrderID: 'ORD-1016', Date: '2026-09-03', Region: 'Europe', Country: 'Sweden', City: 'Stockholm', Lat: 59.3293, Lon: 18.0686, Category: 'AI Tools', Product: 'Neural Studio', Channel: 'Online', Quantity: 17, Price: 950, Revenue: 16150, Cost: 5000, Profit: 11150, Target: 15000 },
  { OrderID: 'ORD-1017', Date: '2026-10-12', Region: 'North America', Country: 'United States', City: 'Austin', Lat: 30.2672, Lon: -97.7431, Category: 'Security', Product: 'ZeroTrust Vault', Channel: 'Enterprise', Quantity: 21, Price: 1800, Revenue: 37800, Cost: 12400, Profit: 25400, Target: 32000 },
  { OrderID: 'ORD-1018', Date: '2026-11-05', Region: 'Asia Pacific', Country: 'South Korea', City: 'Seoul', Lat: 37.5665, Lon: 126.978, Category: 'AI Tools', Product: 'Neural Studio', Channel: 'Direct', Quantity: 24, Price: 950, Revenue: 22800, Cost: 7100, Profit: 15700, Target: 20000 },
];

const FINANCIAL_ROWS = [
  { Month: '2026-01', Department: 'Cloud Platform', Revenue: 142000, OpEx: 58000, COGS: 34000, EBITDA: 50000, Budget: 135000, CashFlow: 42000 },
  { Month: '2026-02', Department: 'Cloud Platform', Revenue: 156000, OpEx: 60000, COGS: 36000, EBITDA: 60000, Budget: 145000, CashFlow: 51000 },
  { Month: '2026-03', Department: 'AI & Analytics', Revenue: 178000, OpEx: 64000, COGS: 39000, EBITDA: 75000, Budget: 165000, CashFlow: 66000 },
  { Month: '2026-04', Department: 'AI & Analytics', Revenue: 194000, OpEx: 67000, COGS: 41000, EBITDA: 86000, Budget: 180000, CashFlow: 74000 },
  { Month: '2026-05', Department: 'Cybersecurity', Revenue: 210000, OpEx: 70000, COGS: 43000, EBITDA: 97000, Budget: 195000, CashFlow: 84000 },
  { Month: '2026-06', Department: 'Cybersecurity', Revenue: 228000, OpEx: 72000, COGS: 45000, EBITDA: 111000, Budget: 215000, CashFlow: 95000 },
  { Month: '2026-07', Department: 'Enterprise Services', Revenue: 245000, OpEx: 76000, COGS: 48000, EBITDA: 121000, Budget: 230000, CashFlow: 103000 },
  { Month: '2026-08', Department: 'Enterprise Services', Revenue: 262000, OpEx: 78000, COGS: 51000, EBITDA: 133000, Budget: 250000, CashFlow: 115000 },
];

const HR_ROWS = [
  { Department: 'Engineering', Role: 'Senior Engineer', Location: 'Bengaluru', Headcount: 48, AvgSalary: 118000, AttritionRate: 6.2, EngagementScore: 88, OpenPositions: 5 },
  { Department: 'Design & UX', Role: 'Product Designer', Location: 'San Francisco', Headcount: 18, AvgSalary: 132000, AttritionRate: 4.1, EngagementScore: 93, OpenPositions: 2 },
  { Department: 'Data Science', Role: 'ML Architect', Location: 'London', Headcount: 24, AvgSalary: 141000, AttritionRate: 5.5, EngagementScore: 90, OpenPositions: 4 },
  { Department: 'Sales', Role: 'Account Executive', Location: 'New York', Headcount: 34, AvgSalary: 109000, AttritionRate: 11.4, EngagementScore: 81, OpenPositions: 6 },
  { Department: 'Operations', Role: 'Ops Manager', Location: 'Singapore', Headcount: 22, AvgSalary: 96000, AttritionRate: 7.0, EngagementScore: 85, OpenPositions: 2 },
  { Department: 'Customer Success', Role: 'Solutions Lead', Location: 'Berlin', Headcount: 27, AvgSalary: 94000, AttritionRate: 6.8, EngagementScore: 87, OpenPositions: 3 },
];

export function getSampleDatasets(): Dataset[] {
  return [
    profileDataset('sample-sales', 'Global Sales & Geo Revenue', 'BUILT-IN', SALES_ROWS, { fileName: 'global_sales_2026.csv' }),
    profileDataset('sample-finance', 'Corporate Financial P&L', 'BUILT-IN', FINANCIAL_ROWS, { fileName: 'financial_pnl_2026.xlsx' }),
    profileDataset('sample-hr', 'HR Workforce Analytics', 'BUILT-IN', HR_ROWS, { fileName: 'hr_workforce_2026.json' }),
  ];
}
