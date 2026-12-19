import { Router } from 'express';
import * as commentController from '../controllers/commentController.js';
import * as ticketController from '../controllers/ticketController.js';
import { authenticate, authorize } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { createCommentSchema, listCommentsSchema } from '../validators/commentValidators.js';
import { idParams } from '../validators/common.js';
import {
  assignTicketSchema,
  createTicketSchema,
  listTicketsSchema,
  updateTicketSchema,
} from '../validators/ticketValidators.js';

const router = Router();

router.use(authenticate);

router
  .route('/')
  .get(validate({ query: listTicketsSchema }), ticketController.list)
  .post(authorize(ROLES.CUSTOMER), validate({ body: createTicketSchema }), ticketController.create);

router
  .route('/:id')
  .get(validate({ params: idParams }), ticketController.get)
  .patch(validate({ params: idParams, body: updateTicketSchema }), ticketController.update)
  .delete(authorize(ROLES.ADMIN), validate({ params: idParams }), ticketController.remove);

router.patch(
  '/:id/assign',
  authorize(ROLES.ADMIN),
  validate({ params: idParams, body: assignTicketSchema }),
  ticketController.assign,
);

router
  .route('/:id/comments')
  .get(validate({ params: idParams, query: listCommentsSchema }), commentController.list)
  .post(validate({ params: idParams, body: createCommentSchema }), commentController.create);

export default router;
