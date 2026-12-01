import {Button, Dialog, DialogActions, DialogContent, makeStyles, Typography} from "@material-ui/core";
import WarningIcon from "@material-ui/icons/Warning";
import React from "react";
import {useTranslation} from "react-i18next";
import {useSelector} from "react-redux";
import moment from "moment";
import {keycloakData} from "../../../redux/selectors/user";
import {cancelScheduledOrder, getScheduledOrders} from "../../../services/payments.service";

const useStyles = makeStyles({
    updateButton: {
        borderRadius: "0.3125rem",
        background: "#3376D6",
    },
    switchMembershipButton: {
        borderRadius: "0.3125rem",
        border: "1px solid #3376D6",
        color: "#3376D6",
    },
    cancelMembershipButton: {
        color: "#3376D6",
    },
});

export default function PaymentAction({membershipData}) {
    const {t, i18n} = useTranslation();
    const classes = useStyles();
    const email = useSelector(keycloakData)?.profile?.email;
    const active = membershipData?.active;
    // A pay-at-course-end registration (not charged yet); undefined while loading.
    const [scheduled, setScheduled] = React.useState();
    const [confirmCancel, setConfirmCancel] = React.useState(false);
    const [cancelState, setCancelState] = React.useState(); // "busy" | "failed"

    const loadScheduled = React.useCallback(() => {
        if (active || !email) {
            setScheduled(null);
            return;
        }
        getScheduledOrders(email)
            .then((orders) => setScheduled(orders?.[0] || null))
            // On error show neither the registration nor "Activate": a registered member must not be pushed to pay again.
            .catch(console.error);
    }, [active, email]);
    React.useEffect(loadScheduled, [loadScheduled]);

    const closeConfirm = () => {
        setConfirmCancel(false);
        setCancelState();
    };

    const cancelRegistration = () => {
        setCancelState("busy");
        cancelScheduledOrder(scheduled.ID)
            .then(() => {
                closeConfirm();
                loadScheduled();
            })
            .catch(() => setCancelState("failed"));
    };

    // Charge day reached: the first charge was declined and is retried daily; cancel is no longer allowed.
    const due = scheduled && !moment(scheduled.StartingDate).isAfter(moment(), "day");
    const noCard = scheduled && !scheduled.card_details_id;

    const redirectToPayment = () => {
        window
            .open(
                `${window.location.origin}/pay/membership?lang=${i18n.language}`,
                "_blank"
            )
            .focus();
    };

    const updatePaymentDetail = () => {
        const orderId = membershipData.details?.automatic?.order_id
        window.location.href = `${window.location.origin}/pay/membership/payment/update/${orderId}?lang=${i18n.language}`;
    };

    const switchMembershipType = () => {
        window.location.href = `${window.location.origin}/pay/membership?lang=${i18n.language}`;
    };

    const cancelMembership = () => {
        window.location.href = `${window.location.origin}/pay/membership/cancellation?lang=${i18n.language}`;
    };

    let showActivate, showUpdatePayment, showNewPayment, showSwitchCancel = false;

    switch (membershipData?.type) {
        case "automatic":
            showUpdatePayment = true
            showSwitchCancel = true
            break;
        case "manual":
            showNewPayment = true
            showSwitchCancel = true
            break;
        case "special":
            showSwitchCancel = true
            break;
        case "helphaver":
            showSwitchCancel = true
            break;
        default:
            showActivate = true;
            break;
    }

    return (
        <div>
            {showActivate && scheduled && (
                <>
                    <Typography variant="h6" gutterBottom>
                        {t(`Membership.${due ? "scheduled_declined" : noCard ? "scheduled_add_card" : "scheduled_registered"}`,
                            {date: moment(scheduled.StartingDate).format("DD-MM-YYYY")})}
                    </Typography>
                    <Button
                        variant="contained"
                        color="primary"
                        className={classes.updateButton}
                        href={`${window.location.origin}/pay/membership/payment/update/${scheduled.ID}?lang=${i18n.language}`}>
                        {t(noCard && !due ? "Membership.add_card" : "Membership.change_card")}
                    </Button>
                    &nbsp;
                    {!due && (
                        <Button
                            className={classes.cancelMembershipButton}
                            onClick={() => setConfirmCancel(true)}>
                            {t("Membership.cancel_registration")}
                        </Button>
                    )}
                    <Dialog open={confirmCancel} onClose={closeConfirm}>
                        <DialogContent style={{textAlign: "center"}}>
                            <WarningIcon style={{color: "red", height: "45px", width: "45px"}}/>
                            <Typography variant="h6" gutterBottom>
                                {t("Membership.cancel_registration_title")}
                            </Typography>
                            <Typography>{t("Membership.cancel_registration_text")}</Typography>
                            {cancelState === "failed" && (
                                <Typography color="error">{t("Membership.cancel_registration_failed")}</Typography>
                            )}
                        </DialogContent>
                        <DialogActions>
                            <Button variant="outlined" color="primary" onClick={closeConfirm}>
                                {t("Membership.keep_registration")}
                            </Button>
                            <Button variant="contained" color="primary" disabled={cancelState === "busy"} onClick={cancelRegistration}>
                                {t("Membership.cancel_registration")}
                            </Button>
                        </DialogActions>
                    </Dialog>
                </>
            )}
            {showActivate && scheduled === null && (
                <Button
                    variant="contained"
                    color="primary"
                    className={classes.primaryButton}
                    onClick={redirectToPayment}>
                    {t("Membership.activate_membership")}
                </Button>
            )}
            &nbsp;
            {showUpdatePayment && (
                <Button
                    variant="contained"
                    color="primary"
                    className={classes.updateButton}
                    onClick={updatePaymentDetail}>
                    {t("Membership.update_payment_details")}
                </Button>
            )}
            &nbsp;
            {showNewPayment && (
                <Button
                    variant="contained"
                    color="primary"
                    className={classes.primaryButton}
                    onClick={redirectToPayment}>
                    {t("Membership.make_new_payment")}
                </Button>
            )}
            &nbsp;
            {showSwitchCancel && (
                <Button
                    variant="outlined"
                    color="primary"
                    className={classes.switchMembershipButton}
                    onClick={switchMembershipType}>
                    {t("Membership.switch_membership_type")}
                </Button>
            )}
            &nbsp;
            {showSwitchCancel && (
                <Button
                    className={classes.cancelMembershipButton}
                    onClick={cancelMembership}>
                    {t("Membership.cancel_membership")}
                </Button>
            )}
        </div>
    );
}
