import {Button, Dialog, DialogActions, DialogContent, makeStyles, Typography} from "@material-ui/core";
import WarningIcon from "@material-ui/icons/Warning";
import React from "react";
import {useTranslation} from "react-i18next";
import moment from "moment";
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
    const redirectToPayment = () => {
        window
            .open(
                `${window.location.origin}/pay/membership?lang=${i18n.language}`,
                "_blank"
            )
            .focus();
    };

    const updateUrl = (orderId) => `${window.location.origin}/pay/membership/payment/update/${orderId}?lang=${i18n.language}`;

    const updatePaymentDetail = () => {
        window.location.href = updateUrl(membershipData.details?.automatic?.order_id);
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

    // A pay-at-course-end registration (not charged yet); undefined while loading.
    const [scheduled, setScheduled] = React.useState();
    const [cancel, setCancel] = React.useState(); // "confirm" | "busy" | "failed"

    const future = (o) => moment(o.StartingDate).isAfter();
    const loadScheduled = React.useCallback(() => {
        getScheduledOrders()
            .then((orders) => setScheduled(orders?.find((o) => o.card_details_id || future(o)) || null)) // a card-less one past its day is closed by the next run
            // On error fall back to the old behaviour (show "Activate") rather than an empty area.
            .catch(() => setScheduled(null));
    }, []);
    React.useEffect(loadScheduled, [loadScheduled]);

    const cancelRegistration = () => {
        setCancel("busy");
        cancelScheduledOrder(scheduled.ID)
            // 404: no longer cancellable (charge day reached) — just close and reload.
            .then(() => setCancel(), (e) => setCancel(e?.response?.status === 404 ? undefined : "failed"))
            .finally(loadScheduled);
    };

    // Charge time reached: the first charge is being processed (or was declined and is retried daily); cancel is no longer allowed.
    const state = scheduled && (!scheduled.card_details_id ? "add_card"
        : future(scheduled) ? "registered" : "declined");
    const due = state === "declined";

    return (
        <div>
            {scheduled && ( // manual and special members may register too (a helphaver is refused at redeem)
                <>
                    <Typography variant="h6" gutterBottom>
                        {/* Membership.scheduled_add_card / scheduled_registered / scheduled_declined */}
                        {t(`Membership.scheduled_${state}`,
                            {date: moment.utc(scheduled.StartingDate).format("DD/MM/YYYY")})}
                    </Typography>
                    <Button
                        variant="contained"
                        color="primary"
                        className={classes.updateButton}
                        href={updateUrl(scheduled.ID)}>
                        {t(state === "add_card" ? "Membership.add_card" : "Membership.change_card")}
                    </Button>
                    &nbsp;
                    {!due && (
                        <Button
                            className={classes.cancelMembershipButton}
                            onClick={() => setCancel("confirm")}>
                            {t("Membership.cancel_registration")}
                        </Button>
                    )}
                    <Dialog open={!!cancel && !due} onClose={() => cancel !== "busy" && setCancel()}>
                        <DialogContent style={{textAlign: "center"}}>
                            <WarningIcon style={{color: "red", height: "45px", width: "45px"}}/>
                            <Typography variant="h6" gutterBottom>
                                {t("Membership.cancel_registration_title")}
                            </Typography>
                            <Typography>{t("Membership.cancel_registration_text")}</Typography>
                            {cancel === "failed" && (
                                <Typography color="error">{t("Membership.cancel_registration_failed")}</Typography>
                            )}
                        </DialogContent>
                        <DialogActions>
                            <Button variant="outlined" color="primary" disabled={cancel === "busy"} onClick={() => setCancel()}>
                                {t("Membership.keep_registration")}
                            </Button>
                            <Button variant="contained" color="primary" disabled={cancel === "busy"} onClick={cancelRegistration}>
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
