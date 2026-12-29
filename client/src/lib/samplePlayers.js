// Made-up names, offered when the squad is empty.
export const samplePlayers = [
  ['Kiran Dsouza', 1, 'Wicketkeeper', ''], ['Arjun Menon', 7, 'All-rounder', 'Right-arm fast-medium'],
  ['Rohan Bhatt', 18, 'Batter', 'Right-arm off-break'], ['Dev Malhotra', 45, 'Batter', ''],
  ['Sameer Qureshi', 10, 'Batter', 'Leg-break'], ['Nikhil Rao', 33, 'All-rounder', 'Left-arm orthodox'],
  ['Farhan Sheikh', 11, 'All-rounder', 'Right-arm medium'], ['Vivek Iyer', 27, 'All-rounder', 'Off-break'],
  ['Tejas Patil', 93, 'Bowler', 'Right-arm fast'], ['Harpreet Gill', 5, 'Bowler', 'Left-arm fast-medium'],
  ['Imran Lodhi', 24, 'Bowler', 'Wrist spin'], ['Aditya Nair', 21, 'Batter', ''],
  ['Joel Mathew', 66, 'Bowler', 'Right-arm fast'], ['Yash Kulkarni', 14, 'All-rounder', 'Left-arm orthodox'],
].map(([name, shirtNumber, role, bowlingStyle]) => ({ name, shirtNumber, role, bowlingStyle, handedness: 'Right' }))
