const formatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Asia/Amman' });

module.exports = { formatDate: (date) => formatter.format(date) };
