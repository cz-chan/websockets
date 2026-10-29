la idea de esta app es:

1. el server.ts es el que va a estar escuchando los mensajes del ws
2. estos mensajes son pasados al handler
3. la data de los handlers es pasada al service
4. el service habla con el store ya que aquí están todas las piezas con las que manejar los datos
5. vuelve al cliente por el mismo camino inverso: store -> service -> handler -> server
