const CN_QUESTIONS = [
  {
    id: 'q1',
    question: 'Which layer of the OSI model is responsible for routing packets?',
    options: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'],
    correctOption: 'Network Layer',
  },
  {
    id: 'q2',
    question: 'Which protocol is connection-oriented?',
    options: ['UDP', 'IP', 'TCP', 'ICMP'],
    correctOption: 'TCP',
  },
  {
    id: 'q3',
    question: 'What is the default port number for HTTPS?',
    options: ['21', '80', '443', '25'],
    correctOption: '443',
  },
  {
    id: 'q4',
    question: 'Which device operates primarily at Layer 2 of the OSI model?',
    options: ['Router', 'Hub', 'Switch', 'Gateway'],
    correctOption: 'Switch',
  },
  {
    id: 'q5',
    question: 'CIDR notation /24 corresponds to how many host bits?',
    options: ['8', '16', '24', '32'],
    correctOption: '8',
  },
  {
    id: 'q6',
    question: 'Which protocol translates domain names to IP addresses?',
    options: ['ARP', 'DNS', 'DHCP', 'NAT'],
    correctOption: 'DNS',
  },
  {
    id: 'q7',
    question: 'What is the primary purpose of ARP in IPv4 networks?',
    options: [
      'Resolve MAC address from IP address',
      'Resolve IP address from MAC address',
      'Assign dynamic IP addresses',
      'Encrypt packets end-to-end',
    ],
    correctOption: 'Resolve MAC address from IP address',
  },
  {
    id: 'q8',
    question: 'Which topology has a central connecting device?',
    options: ['Bus', 'Ring', 'Star', 'Mesh'],
    correctOption: 'Star',
  },
  {
    id: 'q9',
    question: 'In TCP, which flag is used to initiate a connection?',
    options: ['ACK', 'FIN', 'SYN', 'RST'],
    correctOption: 'SYN',
  },
  {
    id: 'q10',
    question: 'Which metric is commonly used to measure network delay?',
    options: ['Bandwidth', 'Latency', 'Throughput', 'Jitter Buffer'],
    correctOption: 'Latency',
  },
];

module.exports = CN_QUESTIONS;
