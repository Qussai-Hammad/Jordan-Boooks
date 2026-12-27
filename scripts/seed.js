/* Adds sample books for trying out the shop. Books that already exist are skipped. */
const mongoose = require('mongoose');
const config = require('../src/config');
const Book = require('../src/models/book');
const { bookSchema, validate } = require('../src/utils/validation');

const cover = (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
// Does not exist on purpose: the shop then draws its own cover.
const NO_COVER = 'https://example.com/no-cover.jpg';

// [name, author, image, price, copies in stock, about]. The last ones appear first in the shop.
const BOOKS = [
  ['The Pragmatic Programmer', 'Andrew Hunt, David Thomas', cover('9780201616224'), 39.5, 0, 'Practical advice on the craft of software, from writing flexible code to taking responsibility for your work.'],
  ['Clean Code', 'Robert C. Martin', cover('9780132350884'), 34.99, 5, 'How to tell good code from bad, and how to turn one into the other. With many worked examples in Java.'],
  ['Thinking, Fast and Slow', 'Daniel Kahneman', cover('9780374533557'), 16.5, 8, 'A Nobel Prize winner explains the two ways we think, one quick and intuitive, one slow and deliberate, and how each can mislead us.'],
  ['Crime and Punishment', 'Fyodor Dostoyevsky', cover('9780140449136'), 11, 6, 'A poor former student in St Petersburg commits a murder, and then has to live with it.'],
  ['To Kill a Mockingbird', 'Harper Lee', cover('9780061120084'), 13.25, 10, 'Young Scout Finch watches her father defend a Black man falsely accused of a crime in 1930s Alabama.'],
  ['رجال في الشمس', 'غسان كنفاني', NO_COVER, 6.5, 4, 'رواية قصيرة عن ثلاثة رجال فلسطينيين يحاولون الوصول إلى الكويت بحثًا عن العمل وحياة أفضل.'],
  ['Things Fall Apart', 'Chinua Achebe', cover('9780385474542'), 12, 7, 'Okonkwo, a respected man in an Igbo village, sees his world change with the arrival of missionaries and colonial rule.'],
  ['Atomic Habits', 'James Clear', cover('9780735211292'), 17.99, 25, 'A practical guide to building good habits and breaking bad ones, through small changes that add up.'],
  ['1984', 'George Orwell', cover('9780451524935'), 9.99, 14, 'Winston Smith lives under the constant watch of the Party, and begins to think for himself.'],
  ['Pride and Prejudice', 'Jane Austen', cover('9780141439518'), 8, 20, 'Elizabeth Bennet and Mr Darcy misjudge each other, and slowly learn how wrong they were.'],
  ['موسم الهجرة إلى الشمال', 'الطيب صالح', NO_COVER, 7.75, 1, 'يعود الراوي إلى قريته على ضفاف النيل بعد سنوات من الدراسة في أوروبا، فيلتقي بمصطفى سعيد وماضيه الغامض.'],
  ['Sapiens', 'Yuval Noah Harari', cover('9780062316097'), 18.99, 12, 'A short history of our species, from the first humans to the present day.'],
  ['The Hobbit', 'J. R. R. Tolkien', cover('9780547928227'), 12, 9, 'Bilbo Baggins leaves his comfortable home to help a company of dwarves win back their treasure from a dragon.'],
  ['Season of Migration to the North', 'Tayeb Salih', cover('9781590173022'), 11.25, 3, 'A man returns to his village on the Nile after years of study in Europe, and meets the mysterious Mustafa Sa’eed.'],
  ['Men in the Sun', 'Ghassan Kanafani', cover('9780894108570'), 14.5, 5, 'Three Palestinian men try to reach Kuwait in search of work. With other Palestinian stories.'],
  ['The Alchemist', 'Paulo Coelho', cover('9780062315007'), 10.5, 15, 'Santiago, a shepherd from Andalusia, travels to the Egyptian desert to look for a treasure he has dreamed of.'],
];

async function main() {
  if (config.isProduction) throw new Error('Sample books are not meant for the real shop');
  await mongoose.connect(config.dbUrl, { serverSelectionTimeoutMS: 10_000 });

  let added = 0;
  for (const [name, author, image, price, instock, about] of BOOKS) {
    if (await Book.exists({ name, author })) continue;
    const { value, error } = validate(bookSchema, { name, author, image, price, instock, about });
    if (error) throw new Error(`${name}: ${error}`);
    await Book.create(value);
    added += 1;
  }
  console.log(`Added ${added} sample books, skipped ${BOOKS.length - added} that already exist`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
