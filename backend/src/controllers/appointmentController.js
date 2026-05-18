const prisma = require('../config/prisma');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * Crear una nueva cita (RF07)
 */
exports.createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, reason } = req.body;
  
  if (!doctorId) {
    res.status(400);
    throw new Error('El médico es obligatorio.');
  }
  if (!date || isNaN(new Date(date).getTime())) {
    res.status(400);
    throw new Error('La fecha es obligatoria y debe ser válida.');
  }
  if (new Date(date) < new Date()) {
    res.status(400);
    throw new Error('La fecha de la cita no puede estar en el pasado.');
  }
  const finalReason = (!reason || reason.trim().length === 0) ? 'No especificado' : reason.trim();
  
  // 1. Verificar perfil de paciente
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: req.user.userId }
  });

  if (!patient) {
    res.status(404);
    throw new Error('Se requiere un perfil de paciente para agendar citas.');
  }

  // 2. Verificar exclusividad de horario
  const appointmentDate = new Date(date);
  const existingAppointment = await prisma.appointment.findFirst({
    where: {
      doctorId,
      date: appointmentDate,
      status: { not: 'CANCELLED' }
    }
  });

  if (existingAppointment) {
    res.status(400);
    throw new Error('Lo sentimos, esta hora ya ha sido reservada.');
  }

  // 3. Crear la cita
  const newAppointment = await prisma.appointment.create({
    data: {
      patientId: patient.id,
      doctorId,
      date: appointmentDate,
      status: 'PENDING',
      reason: finalReason
    },
    include: { doctor: true, patient: true }
  });

  res.status(201).json({ message: 'Cita agendada exitosamente', appointment: newAppointment });
});

/**
 * Obtener mis citas (RF08)
 */
exports.getMyAppointments = asyncHandler(async (req, res) => {
  let appointments;

  if (req.user.role === 'PATIENT') {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    appointments = await prisma.appointment.findMany({
      where: { patientId: patient.id, hiddenFromPatient: false },
      include: { doctor: { include: { user: { select: { rut: true } } } } },
      orderBy: { date: 'asc' }
    });
  } else if (req.user.role === 'DOCTOR') {
    const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user.userId } });
    appointments = await prisma.appointment.findMany({
      where: { doctorId: doctor.id },
      include: { patient: { include: { user: { select: { rut: true } } } } },
      orderBy: { date: 'asc' }
    });
  } else {
    res.status(403);
    throw new Error('Rol no autorizado para ver citas.');
  }

  res.json(appointments);
});

/**
 * Actualizar estado de una cita (RF08, RF09)
 */
exports.updateStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['PENDING', 'COMPLETED', 'CANCELLED'];
  if (!validStatuses.includes(status)) {
    res.status(400);
    throw new Error('Estado inválido. Solo puede ser PENDING, COMPLETED o CANCELLED.');
  }

  const appointment = await prisma.appointment.findUnique({ where: { id } });

  if (!appointment) {
    res.status(404);
    throw new Error('Cita no encontrada.');
  }

  // Validación de permisos por rol
  if (req.user.role === 'PATIENT') {
    const patientProfile = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    if (appointment.patientId !== patientProfile.id) {
      res.status(403);
      throw new Error('No tienes permiso para actualizar esta cita.');
    }
    if (status !== 'CANCELLED') {
      res.status(403);
      throw new Error('Los pacientes solo pueden cancelar sus citas.');
    }
  } else if (req.user.role === 'DOCTOR') {
    const doctorProfile = await prisma.doctorProfile.findUnique({ where: { userId: req.user.userId } });
    if (appointment.doctorId !== doctorProfile.id) {
      res.status(403);
      throw new Error('No tienes permiso para actualizar esta cita.');
    }
  }
  // ADMIN puede actualizar cualquiera
  
  const updatedAppointment = await prisma.appointment.update({
    where: { id },
    data: { status }
  });

  res.json({ message: `Estado actualizado a ${status}`, appointment: updatedAppointment });
});

/**
 * Ocultar una cita del historial del paciente (CANCELLED o COMPLETED)
 */
exports.hideAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (req.user.role !== 'PATIENT') {
    res.status(403);
    throw new Error('Solo los pacientes pueden ocultar citas de su historial.');
  }

  const patientProfile = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
  const appointment = await prisma.appointment.findUnique({ where: { id } });

  if (!appointment) {
    res.status(404);
    throw new Error('Cita no encontrada.');
  }

  if (appointment.patientId !== patientProfile.id) {
    res.status(403);
    throw new Error('No tienes permiso para ocultar esta cita.');
  }

  if (appointment.status === 'PENDING') {
    res.status(400);
    throw new Error('No puedes ocultar una cita que aún está pendiente.');
  }

  const updatedAppointment = await prisma.appointment.update({
    where: { id },
    data: { hiddenFromPatient: true }
  });

  res.json({ message: 'Cita ocultada del historial', appointment: updatedAppointment });
});

/**
 * Limpiar todas las citas CANCELLED del historial del paciente
 */
exports.hideAllCancelledAppointments = asyncHandler(async (req, res) => {
  if (req.user.role !== 'PATIENT') {
    res.status(403);
    throw new Error('Solo los pacientes pueden limpiar su historial de citas.');
  }

  const patientProfile = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });

  const result = await prisma.appointment.updateMany({
    where: { 
      patientId: patientProfile.id,
      status: 'CANCELLED',
      hiddenFromPatient: false
    },
    data: { hiddenFromPatient: true }
  });

  res.json({ message: `Se han ocultado ${result.count} citas canceladas del historial.` });
});
