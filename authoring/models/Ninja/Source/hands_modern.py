"""Worn silver armor uses the same plate and hinge dimensions as Classic."""
import hands
def build(elbow,side):
    return hands.build(elbow,side,modern=True)
