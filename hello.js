// A small, meaningless piece of code. Feel free to delete it.

const GREETINGS = ['Hello', 'Hi', 'Hey', 'Howdy'];

function greet(name = 'world') {
  const pick = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  return `${pick}, ${name}!`;
}

if (require.main === module) {
  console.log(greet(process.argv[2]));
}

module.exports = { greet };
