"""BLC Berkshire (v0.99.4): the cast of 'Two Sides, No Middle', Berkshire's Loudest Conversation. Every person here is
made up; the politicians are parodies of types, not of anyone real. Fish Audio voice-library models."""
CAST = {
    # the presenters
    'CLIVE':   dict(name='Clive Thorncroft', voice='b7f1aae6de274690b20cfe990b953b67'),   # right of centre, blazer, Range Rover
    'FLISS':   dict(name='Fliss Barnaby', voice='14a35dc1f1024e61a69cab445c0a8f7d'),      # left of centre, oat flat white, renter
    'VO':      dict(name='BLC', voice='37ba9c63862845758bf6edc3c85256c9'),                 # the station voice and the adverts
    # the politicians (all invented)
    'PEREGRINE': dict(name='Rt Hon Peregrine Gaunt-Hastings MP', voice='65c0b8155c464a648161af8877404f11'),
    'ROGER':   dict(name='Dr Roger Thistlewood MP', voice='4ded85577e3243dcae310903d0ae75cc'),
    'DEL':     dict(name='Del Brannigan', voice='12b9cf3b5adf4071a123c19cba476437'),
    'WENDY':   dict(name='Cllr Wendy Pellow', voice='a4c68282850b4568bc92749fa2c16815'),
    'MOSS':    dict(name='Moss Featherstone', voice='7a8edf04bc874e60b35570d1371a7a58'),
    # the callers (down the phone line)
    'GARY':    dict(name='Gary, Tilehurst', voice='a458fc6851c740308317659373976025', phone=True),
    'BEV':     dict(name='Bev, Woodley', voice='7c071b6011834577bd104f3ee8127011', phone=True),
    'KEITH':   dict(name='Keith, Earley', voice='8edb4df634734ed9aaf6eedb96f50879', phone=True),
    'DARREN':  dict(name='Darren, Bracknell', voice='c6c73aec89ea4058811fa2d48240eaf3', phone=True),
    'MAUREEN': dict(name='Maureen, Caversham', voice='bebd3797a58b4b3d9934bf86776b7d2b', phone=True),
    'SMUDGE':  dict(name='Smudge, Didcot', voice='d33bd87d47a04c2eada3c5438047e32d', phone=True),
    'SHONA':   dict(name='Shona, Wokingham', voice='7953996f0a7b49d8b1d1877d715f22bb', phone=True),
    'SIOBHAN': dict(name='Siobhan, Reading', voice='29509e20f1a14a8698ffb42134fc944d', phone=True),
    'TRACEY':  dict(name='Tracey, Theale', voice='7c578481c20447d988ef91b2bd3fef56', phone=True),
    'TOBY':    dict(name='Toby, Henley', voice='08b4100b4c3747fe84ed8b57d26a95ba', phone=True),
    'JORDAN':  dict(name='Jordan, Whitley', voice='2dce723ccdb24788a6b982cac31f0ff1', phone=True),
    'KEZ':     dict(name='Kez, Oxford Road', voice='fa0e8bf1078d4e86bc86f18a2f32bb41', phone=True),
    'ANGUS':   dict(name='Angus, Newbury', voice='18906fd799f542e588f2212f0fd863d0', phone=True),
    'BRENDA':  dict(name='Brenda, Thatcham', voice='6d5bb0acab55498783ab00bacef0c700', phone=True),
    'WENDY_PH': dict(name='Cllr Wendy Pellow (on the line)', voice='a4c68282850b4568bc92749fa2c16815', phone=True),
}
