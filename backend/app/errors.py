class Problem(Exception):
    def __init__(self, status, code, message, fields=None, dependencies=None):
        self.status = status
        self.body = {
            "error": {
                "code": code,
                "message": message,
                "fields": fields or {},
                "dependencies": dependencies or [],
            }
        }
