import type { InputKind } from '../engine/types';

export interface CsvSample {
  id: string;
  title: string;
  description: string;
  meta: string;
  fileName: string;
  kind: InputKind;
  text: string;
}

export const PUNE_HOSPITAL_EXPORT: CsvSample = {
  id: 'pune-hospital-csv',
  title: '15-row Pune hospital export',
  description: 'Sanitized-looking CSV with k=1 quasi-identifier tuples, quoted commas and a sensitive diagnosis column.',
  meta: 'CSV · 15 rows · k=1 · quoted commas',
  fileName: 'pune-hospital-export.csv',
  kind: 'csv',
  text: `Patient_ID,Email,Phone,Aadhaar,PIN,DOB,Gender,Diagnosis
PT-1001,ananya.rao@example.com,+91-9820011201,5709 8431 4872,411045,14/08/1991,Female,"Type 2 Diabetes, controlled"
PT-1002,rohan.sharma@finpay.in,+91-9820112233,2268 0670 5600,411045,22/03/1987,Male,Hypertension
PT-1003,priya.nair@gmail.com,+91-9820011203,2818 3259 8865,411038,05/11/1982,Female,Migraine
PT-1004,arjun.desai@example.org,+91-9820011204,8620 1540 2201,411004,19/07/1995,Male,Asthma
PT-1005,meera.iyer@example.com,+91-9820011205,2224 7601 6682,411057,30/01/1978,Female,"Type 2 Diabetes, uncontrolled"
PT-1006,kabir.singh@example.net,+91-9820011206,8313 9234 4031,411045,12/12/1991,Male,Hypertension
PT-1007,sara.khan@example.com,+91-9820011207,4031 0803 5188,411038,08/09/1988,Female,Asthma
PT-1008,vikram.patil@example.in,+91-9820011208,9908 9493 5955,411004,27/06/1983,Male,Migraine
PT-1009,neha.joshi@example.com,+91-9820011209,9795 7401 6982,411057,16/04/1994,Female,"Type 2 Diabetes, controlled"
PT-1010,aditya.kulkarni@example.com,+91-9820011210,2448 3312 1500,411011,03/10/1979,Male,Hypertension
PT-1011,isha.mehta@example.com,+91-9820011211,4689 8077 8819,411045,21/05/1990,Female,Migraine
PT-1012,dev.malhotra@example.com,+91-9820011212,6868 6298 2625,411038,11/02/1985,Male,Asthma
PT-1013,ritu.verma@example.com,+91-9820011213,5199 2068 5333,411004,29/08/1992,Female,"Type 2 Diabetes, uncontrolled"
PT-1014,omkar.deshpande@example.com,+91-9820011214,6217 1892 1495,411057,07/07/1981,Male,Hypertension
PT-1015,tara.bose@example.com,+91-9820011215,9789 7847 4251,411057,18/03/1980,Female,Asthma
`,
};
