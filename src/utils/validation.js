const Joi = require('joi');

const text = (label, max) => Joi.string().trim().max(max).required().label(label);

const bookSchema = Joi.object({
  name: text('Name', 200),
  author: text('Author', 200),
  image: text('Image URL', 2000).uri({ scheme: ['http', 'https'] }),
  price: Joi.number().min(0).max(100_000).precision(2).required().label('Price'),
  instock: Joi.number().integer().min(0).max(1_000_000).required().label('In stock'),
  about: text('About', 10_000),
});

const reviewSchema = Joi.object({
  rating: Joi.number()
    .integer()
    .min(1)
    .max(5)
    .required()
    .label('Rating')
    .messages({
      'any.required': 'Please choose a star rating',
      'number.min': 'Please choose a star rating',
    }),
  body: text('Review text', 5000),
});

const registerSchema = Joi.object({
  username: text('Username', 50),
  email: text('Email', 254).email().lowercase(),
  location: text('Location', 300),
  password: Joi.string().min(8).max(200).required().label('Password'),
});

const loginSchema = Joi.object({
  username: Joi.string().trim().required().label('Username'),
  password: Joi.string().required().label('Password'),
});

/** Returns { value, error }, where error is one readable sentence or null. */
function validate(schema, input) {
  const { value, error } = schema.validate(input ?? {}, {
    abortEarly: false,
    stripUnknown: true,
    errors: { wrap: { label: false } },
  });
  return { value, error: error ? error.details.map((d) => d.message).join('. ') : null };
}

module.exports = { bookSchema, reviewSchema, registerSchema, loginSchema, validate };
